import type { BrandEntity } from "../../../types/entities";
import type { SuccessPayload } from "../../../common/utils/response";
import { BrandDbRow } from "../../../persistence/brand/brand-row.mapper";

export type BrandResponse = {
  brand_id: string;
  name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  logo_public_id: string | null;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
};

export type BrandSuccessResponse = SuccessPayload<BrandResponse>;
export type BrandListSuccessResponse = SuccessPayload<BrandResponse[]> & {
  total: number;
};
