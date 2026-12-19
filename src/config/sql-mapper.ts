import fs from "fs";
import path from "path";
import mybatisMapper from "mybatis-mapper";
import type { Pool, PoolClient, QueryResult, QueryResultRow } from "pg";
import { pool } from "./database";

/**
 * Builds SQL from MyBatis XML only. Row → entity mapping is explicit per domain
 * Row shape = tên cột PostgreSQL (vd. brand_id). No @Mapper proxy in Node.
 */

const MAPPER_ROOT = path.resolve(__dirname, "../../database/mapper");

const collectMapperXml = (dir: string): string[] => {
  if (!fs.existsSync(dir)) return [];
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...collectMapperXml(full));
    else if (entry.name.endsWith(".xml")) files.push(full);
  }
  return files;
};

let mapperReady = false;

export const initSqlMapper = (): void => {
  if (mapperReady) return;
  const xmlFiles = collectMapperXml(MAPPER_ROOT);
  if (!xmlFiles.length) {
    throw new Error(`No mapper XML files under ${MAPPER_ROOT}`);
  }
  mybatisMapper.createMapper(xmlFiles);
  mapperReady = true;
};

/**
 * mybatis-mapper serializes JS arrays as JSON ("[]" / ["a"]), which PostgreSQL
 * rejects for text[]. Convert to Postgres array literals.
 *
 * Prefer unquoted elements ({3}, {#f00}) — if we emit {"3"}, mybatis escapes
 * quotes and PG ends up matching the literal '"3"' instead of '3'.
 */
const toPgTextArrayLiteral = (values: unknown[]): string => {
  if (values.length === 0) return "{}";
  return `{${values
    .map((v) => {
      const s = String(v);
      if (/^[A-Za-z0-9_#.-]+$/.test(s)) return s;
      return `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
    })
    .join(",")}}`;
};

const normalizeMapperParams = (
  param: Record<string, unknown>,
): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(param)) {
    // mybatis-mapper rewrites `!=` to `!==`, so an explicit undefined makes
    // `<if test="field != null">` true and then leaves `#{field}` unsubstituted.
    if (value === undefined) continue;
    // Dates are objects; mybatis JSON.stringifies them and wraps extra quotes
    // that PostgreSQL rejects for timestamp columns.
    if (value instanceof Date) {
      out[key] = value.toISOString();
      continue;
    }
    out[key] = Array.isArray(value) ? toPgTextArrayLiteral(value) : value;
  }
  return out;
};

/**
 * mybatis-mapper escapes values with MySQL rules (\%, \\, \n, \').
 * PostgreSQL stores those backslashes literally, so each save adds another one.
 * Restore standard SQL string literals before the query runs.
 */
const restorePostgresStringLiterals = (sql: string): string =>
  sql.replace(/'(?:[^']|'')*'/g, (literal) => {
    const body = literal.slice(1, -1);
    const restored = body
      .replace(/\\\\\\"/g, '"')
      .replace(/\\''/g, "''")
      .replace(/\\\\/g, "\u0001")
      .replace(/\\n/g, "\n")
      .replace(/\\r/g, "\r")
      .replace(/\\t/g, "\t")
      .replace(/\\0/g, "\0")
      .replace(/\\%/g, "%")
      .replace(/\\"/g, '"')
      .replace(/\u0001/g, "\\");
    return `'${restored}'`;
  });

export const getSql = (
  namespace: string,
  statementId: string,
  param: Record<string, unknown> = {},
): string => {
  initSqlMapper();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sql = mybatisMapper.getStatement(
    namespace,
    statementId,
    normalizeMapperParams(param) as any,
  );
  return restorePostgresStringLiterals(sql);
};

type DbClient = Pool | PoolClient;

export const selectList = async <T extends QueryResultRow>(
  namespace: string,
  statementId: string,
  param: Record<string, unknown> = {},
  client: DbClient = pool,
): Promise<T[]> => {
  const result: QueryResult<T> = await client.query(getSql(namespace, statementId, param));
  return result.rows;
};

export const selectOne = async <T extends QueryResultRow>(
  namespace: string,
  statementId: string,
  param: Record<string, unknown> = {},
  client: DbClient = pool,
): Promise<T | null> => {
  const rows = await selectList<T>(namespace, statementId, param, client);
  return rows[0] ?? null;
};

export const execute = async (
  namespace: string,
  statementId: string,
  param: Record<string, unknown> = {},
  client: DbClient = pool,
): Promise<number> => {
  const result = await client.query(getSql(namespace, statementId, param));
  return result.rowCount ?? 0;
};

export const withTransaction = async <T>(
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const value = await fn(client);
    await client.query("COMMIT");
    return value;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
