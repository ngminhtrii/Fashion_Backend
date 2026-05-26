/**
 * Nhãn hiển thị cho validation
 */
export const FieldLabels = {
  brandName: "Tên thương hiệu",
  brandDescription: "Mô tả",
  productName: "Tên sản phẩm",
  productDescription: "Mô tả sản phẩm",
  categoryId: "Danh mục",
  brandId: "Thương hiệu",
  categoryName: "Tên danh mục",
  categoryType: "Loại danh mục",
  categoryDescription: "Mô tả",
  categoryBannerTitle: "Tiêu đề banner",
  categoryBannerSubtitle: "Phụ đề banner",
  categoryBannerImageUrl: "Ảnh banner",
  isActive: "Trạng thái hoạt động",
} as const;

/**
 * Message validation dùng chung
 */
export const ValidationMessages = {
  required: (label: string) => `${label} là bắt buộc`,
  string: (label: string) => `${label} phải là chuỗi`,
  minLength: (label: string, min: number) =>
    `${label} phải có ít nhất ${min} ký tự`,
  maxLength: (label: string, max: number) =>
    `${label} không được quá ${max} ký tự`,
  matches: (label: string, hint: string) => `${label} ${hint}`,
  boolean: (label: string) => `${label} không hợp lệ`,
} as const;
