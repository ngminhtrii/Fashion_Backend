import type { PoolClient } from "pg";
import { pool } from "../config/database";

export type ReviewImageRow = {
  id: string;
  reviewId: string;
  url: string;
  publicId: string;
  sortOrder: number;
};

export type ReviewImageDto = {
  id: string;
  url: string;
  publicId: string;
};

const mapImage = (row: ReviewImageRow): ReviewImageDto => ({
  id: row.id,
  url: row.url,
  publicId: row.publicId,
});

export const reviewImageRepository = {
  async listByReviewIds(reviewIds: string[]): Promise<ReviewImageRow[]> {
    if (reviewIds.length === 0) return [];
    const result = await pool.query<ReviewImageRow>(
      `SELECT review_image_id AS "id", review_id AS "reviewId", url,
              public_id AS "publicId", sort_order AS "sortOrder"
       FROM review_image
       WHERE review_id = ANY($1)
       ORDER BY sort_order ASC, created_at ASC`,
      [reviewIds],
    );
    return result.rows;
  },

  async listByReviewId(reviewId: string): Promise<ReviewImageRow[]> {
    return this.listByReviewIds([reviewId]);
  },

  async insertMany(
    tx: PoolClient,
    reviewId: string,
    images: Array<{ url: string; publicId: string; sortOrder: number }>,
  ): Promise<void> {
    for (const image of images) {
      await tx.query(
        `INSERT INTO review_image (review_id, url, public_id, sort_order)
         VALUES ($1, $2, $3, $4)`,
        [reviewId, image.url, image.publicId, image.sortOrder],
      );
    }
  },

  async deleteByIds(
    tx: PoolClient,
    reviewId: string,
    imageIds: string[],
  ): Promise<ReviewImageRow[]> {
    if (imageIds.length === 0) return [];
    const result = await tx.query<ReviewImageRow>(
      `DELETE FROM review_image
       WHERE review_id = $1 AND review_image_id = ANY($2)
       RETURNING review_image_id AS "id", review_id AS "reviewId", url,
                 public_id AS "publicId", sort_order AS "sortOrder"`,
      [reviewId, imageIds],
    );
    return result.rows;
  },
};

export async function attachReviewImages<T extends { id: string }>(
  reviews: T[],
): Promise<Array<T & { images: ReviewImageDto[] }>> {
  const rows = await reviewImageRepository.listByReviewIds(
    reviews.map((review) => review.id),
  );
  const grouped = new Map<string, ReviewImageDto[]>();
  for (const row of rows) {
    const list = grouped.get(row.reviewId) ?? [];
    list.push(mapImage(row));
    grouped.set(row.reviewId, list);
  }
  return reviews.map((review) => ({
    ...review,
    images: grouped.get(review.id) ?? [],
  }));
}
