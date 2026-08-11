import type { SqlDatabase } from '../sqlite/types';
import type { TouristReview } from '../../types';

interface TouristReviewRow {
  id: string;
  date: string;
  sentiment: string;
  author_type: string;
  text: string;
  ring_referenced: string | null;
  dots: number;
}

function fromRow(row: TouristReviewRow): TouristReview {
  return {
    id: row.id,
    date: row.date,
    sentiment: row.sentiment as TouristReview['sentiment'],
    authorType: row.author_type as TouristReview['authorType'],
    text: row.text,
    ringReferenced: row.ring_referenced,
    dots: row.dots,
  };
}

export async function getAllTouristReviews(db: SqlDatabase): Promise<TouristReview[]> {
  const rows = await db.getAllAsync<TouristReviewRow>('SELECT * FROM tourist_reviews ORDER BY date');
  return rows.map(fromRow);
}

export async function insertTouristReview(db: SqlDatabase, review: TouristReview): Promise<void> {
  await db.runAsync(
    `INSERT INTO tourist_reviews (id, date, sentiment, author_type, text, ring_referenced, dots) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [review.id, review.date, review.sentiment, review.authorType, review.text, review.ringReferenced, review.dots]
  );
}
