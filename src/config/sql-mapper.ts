import fs from "fs";
import path from "path";
import mybatisMapper from "mybatis-mapper";
import type { Pool, PoolClient, QueryResult, QueryResultRow } from "pg";
import { pool } from "./database";

/**
 * Builds SQL from MyBatis XML only. Row → entity mapping is explicit per domain
 * (e.g. toBrandEntity in src/persistence/brand/brand-row.mapper.ts). No @Mapper proxy in Node.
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

export const getSql = (
  namespace: string,
  statementId: string,
  param: Record<string, unknown> = {},
): string => {
  initSqlMapper();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return mybatisMapper.getStatement(namespace, statementId, param as any);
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
