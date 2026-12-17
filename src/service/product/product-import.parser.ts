import ExcelJS from "exceljs";
import { AppError } from "../../exceptions/app-error";
import { ErrorMessages } from "../../common/constants/error-messages.vi";
import {
  missingImportHeaders,
  normalizeImportHeader,
  PRODUCT_IMPORT_HEADER_KEYS,
  PRODUCT_IMPORT_MAX_ROWS,
  type ParsedImportRow,
  type ProductImportHeaderKey,
} from "./product-import.logic";

const HEADER_KEYS = new Set<string>(PRODUCT_IMPORT_HEADER_KEYS);

const cellToString = (value: ExcelJS.CellValue): string => {
  if (value == null) return "";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return "";
    if (Number.isInteger(value)) return String(value);
    return String(value);
  }
  if (typeof value === "string") return value.trim();
  if (typeof value === "boolean") return value ? "true" : "false";
  if (value instanceof Date) return "";
  if (typeof value === "object") {
    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText.map((part) => part.text).join("").trim();
    }
    if ("result" in value) {
      return cellToString(value.result as ExcelJS.CellValue);
    }
    if ("text" in value && typeof value.text === "string") {
      return value.text.trim();
    }
  }
  return "";
};

export const parseProductImportWorkbook = async (
  buffer: Buffer,
): Promise<ParsedImportRow[]> => {
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(buffer as unknown as ExcelJS.Buffer);
  } catch {
    throw new AppError(ErrorMessages.PRODUCT_IMPORT_INVALID_FILE, 400);
  }

  const sheet =
    workbook.getWorksheet("San pham") ?? workbook.worksheets[0] ?? null;
  if (!sheet) {
    throw new AppError(ErrorMessages.PRODUCT_IMPORT_EMPTY, 400);
  }

  const headerRow = sheet.getRow(1);
  const columnByKey = new Map<ProductImportHeaderKey, number>();
  headerRow.eachCell({ includeEmpty: false }, (cell, column) => {
    const key = normalizeImportHeader(cellToString(cell.value));
    if (!HEADER_KEYS.has(key)) return;
    if (columnByKey.has(key as ProductImportHeaderKey)) {
      throw new AppError(
        `Cột "${key}" bị lặp trong dòng tiêu đề`,
        400,
      );
    }
    columnByKey.set(key as ProductImportHeaderKey, column);
  });

  const missing = missingImportHeaders([...columnByKey.keys()]);
  if (missing.length > 0) {
    throw new AppError(
      `File thiếu cột: ${missing.join(", ")}`,
      400,
    );
  }

  const rows: ParsedImportRow[] = [];
  const lastRow = sheet.rowCount;
  for (let rowNumber = 2; rowNumber <= lastRow; rowNumber += 1) {
    const sheetRow = sheet.getRow(rowNumber);
    const values: ParsedImportRow["values"] = {};
    let hasValue = false;
    for (const [key, column] of columnByKey) {
      const text = cellToString(sheetRow.getCell(column).value);
      if (text) hasValue = true;
      values[key] = text;
    }
    if (!hasValue) continue;
    rows.push({ row: rowNumber, values });
    if (rows.length > PRODUCT_IMPORT_MAX_ROWS) {
      throw new AppError(ErrorMessages.PRODUCT_IMPORT_TOO_MANY_ROWS, 400);
    }
  }

  if (rows.length === 0) {
    throw new AppError(ErrorMessages.PRODUCT_IMPORT_EMPTY, 400);
  }

  return rows;
};
