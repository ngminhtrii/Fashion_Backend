import ExcelJS from "exceljs";
import { productImportRepository } from "../../repository/product-import.repository";

const HEADERS = [
  "Mã sản phẩm",
  "Tên sản phẩm",
  "Mô tả",
  "Danh mục",
  "Thương hiệu",
  "Màu",
  "Size",
  "Giá bán",
  "Giá vốn",
  "Số lượng",
  "SKU",
  "Phần trăm giảm",
];

const applyHeader = (sheet: ExcelJS.Worksheet, headers: string[]) => {
  sheet.addRow(headers);
  sheet.getRow(1).font = { bold: true };
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  headers.forEach((header, index) => {
    sheet.getColumn(index + 1).width = Math.max(header.length + 4, 16);
  });
};

export const buildProductImportTemplate = async (): Promise<Buffer> => {
  const catalogs = await productImportRepository.loadCatalogs();
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Fashion";

  const sheet = workbook.addWorksheet("San pham");
  applyHeader(sheet, HEADERS);
  sheet.getColumn(3).width = 40;

  const guide = workbook.addWorksheet("Huong dan");
  guide.getColumn(1).width = 120;
  const lines = [
    "Mỗi dòng là một SKU: một sản phẩm, một màu, một size.",
    "Các dòng cùng mã sản phẩm được gom thành một sản phẩm. Mã là số nguyên và được lưu vào hệ thống.",
    "Cùng mã thì tên, mô tả, danh mục và thương hiệu phải giống nhau.",
    "Cùng mã và cùng màu thì giá bán, giá vốn và phần trăm giảm phải giống nhau. Mỗi size là một dòng, có SKU và số lượng riêng.",
    "Danh mục, thương hiệu, màu và size phải có sẵn. Size phải thuộc đúng loại của danh mục (cột type ở sheet Size).",
    "Xóa dòng ví dụ trước khi nhập. Ảnh sản phẩm gắn sau trên trang chi tiết.",
    "",
    "Ví dụ:",
    "1001 | Áo thun basic | Cotton | Áo thun | Local Brand | Đen | 2 | 350000 | 150000 | 10 | AT-1001-DEN-2 | 0",
    "1001 | Áo thun basic | Cotton | Áo thun | Local Brand | Đen | 3 | 350000 | 150000 | 8 | AT-1001-DEN-3 | 0",
    "1001 | Áo thun basic | Cotton | Áo thun | Local Brand | Trắng | 2 | 350000 | 150000 | 6 | AT-1001-TRANG-2 | 0",
  ];
  lines.forEach((line) => guide.addRow([line]));

  const categories = workbook.addWorksheet("Danh muc");
  applyHeader(categories, ["Tên danh mục", "Loại size"]);
  catalogs.categories
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name, "vi"))
    .forEach((category) => categories.addRow([category.name, category.type]));

  const brands = workbook.addWorksheet("Thuong hieu");
  applyHeader(brands, ["Tên thương hiệu"]);
  catalogs.brands
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name, "vi"))
    .forEach((brand) => brands.addRow([brand.name]));

  const colors = workbook.addWorksheet("Mau");
  applyHeader(colors, ["Tên màu"]);
  catalogs.colors
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name, "vi"))
    .forEach((color) => colors.addRow([color.name]));

  const sizes = workbook.addWorksheet("Size");
  applyHeader(sizes, ["Giá trị", "Loại", "Ghi chú"]);
  catalogs.sizes
    .slice()
    .sort(
      (a, b) =>
        a.type.localeCompare(b.type) ||
        String(a.value).localeCompare(String(b.value), "vi", { numeric: true }),
    )
    .forEach((size) => sizes.addRow([size.value, size.type, ""]));

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
};
