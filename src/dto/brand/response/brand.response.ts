import type { SuccessPayload } from "../../../common/utils/response";
import { toBrandDto } from "../../../mapper/brand.mapper";

export type BrandResponse = ReturnType<typeof toBrandDto>;

export const toBrandResponse = toBrandDto;

export type BrandSuccessResponse = SuccessPayload<BrandResponse>;
export type BrandListSuccessResponse = SuccessPayload<BrandResponse[]> & {
  total: number;
};
