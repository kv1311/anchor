import { db } from "../db/index.js";
import { records } from "../db/schema.js";

export class RecordService {
  static async getAll() {
    return db.select().from(records);
  }

  static async create(data: {
    title: string;
    category: string;
    description?: string;
    purchaseDate?: string;
    purchasePrice?: number;
  }) {
    const [record] = await db
      .insert(records)
      .values({
        title: data.title,
        category: data.category,
        description: data.description,
        purchaseDate: data.purchaseDate,
        purchasePrice:
          data.purchasePrice !== undefined
            ? data.purchasePrice.toString()
            : undefined,
      })
      .returning();

    return record;
  }
}