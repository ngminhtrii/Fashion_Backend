export type UploadedProductFile = Express.Multer.File & {
  path: string;
  filename: string;
};

export const productImageMapper = {
  /**
   * Tạo danh sách ảnh sản phẩm từ các file được tải lên
   * @param files Các file được tải lên
   * @returns Danh sách ảnh sản phẩm
   */
  mapCreateImages(files?: UploadedProductFile[]) {
    return files?.length
      ? {
          create: files.map((file, index) => ({
            url: file.path,
            publicId: file.filename,
            isMain: index === 0,
            displayOrder: index,
          })),
        }
      : undefined;
  },

  /**
   * Phân tích thứ tự ảnh từ body
   * @param body Thông tin body
   * @returns Danh sách thứ tự ảnh
   */
  parseImageOrdersFromBody(
    body: unknown,
  ): Array<{ id: string; displayOrder: number }> {
    const rawOrders = Array.isArray(body)
      ? body
      : Array.isArray((body as { imageOrders?: unknown })?.imageOrders)
        ? (body as { imageOrders: unknown[] }).imageOrders
        : [];

    return rawOrders
      .map((item: { _id?: string; id?: string; displayOrder?: number }) => ({
        id: item._id || item.id || "",
        displayOrder: Number(item.displayOrder),
      }))
      .filter((item) => item.id && Number.isFinite(item.displayOrder));
  },
};
