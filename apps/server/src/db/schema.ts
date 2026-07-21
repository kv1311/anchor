import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  numeric,
  date,
} from "drizzle-orm/pg-core";

export const records = pgTable("records", {
  id: uuid("id").defaultRandom().primaryKey(),

  title: varchar("title", { length: 255 }).notNull(),

  category: varchar("category", { length: 100 }).notNull(),

  description: text("description"),

  purchaseDate: date("purchase_date"),

  purchasePrice: numeric("purchase_price", {
    precision: 10,
    scale: 2,
  }),

  createdAt: timestamp("created_at")
    .defaultNow()
    .notNull(),

  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull(),
});