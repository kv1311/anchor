import { relations } from 'drizzle-orm';
import { pgTable, text, timestamp, boolean, integer, varchar, index } from 'drizzle-orm/pg-core';

export const records = pgTable('records', {
  id: varchar('id', { length: 255 }).primaryKey(),
  userId: varchar('user_id', { length: 255 }).notNull().default('default'),
  name: text('name').notNull(),
  description: text('description'),
  tags: text('tags').array(),
  coverImage: text('cover_image'),
  createdAt: timestamp('created_at', { mode: 'string' }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { mode: 'string' }).notNull().defaultNow(),
});

export const items = pgTable('items', {
  id: varchar('id', { length: 255 }).primaryKey(),
  recordId: varchar('record_id', { length: 255 }).notNull().references(() => records.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  occurrenceDate: timestamp('occurrence_date', { mode: 'string' }).notNull(),
  description: text('description'),
  tags: text('tags').array(),
  targetRecordId: varchar('target_record_id', { length: 255 }),
  reminderDate: timestamp('reminder_date', { mode: 'string' }),
  rrule: text('rrule'),
  createdAt: timestamp('created_at', { mode: 'string' }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { mode: 'string' }).notNull().defaultNow(),
}, (table) => [
  index('items_record_id_idx').on(table.recordId),
  index('items_occurrence_date_idx').on(table.occurrenceDate),
]);

export const itemLabelledValues = pgTable('item_labelled_values', {
  id: varchar('id', { length: 255 }).primaryKey(),
  itemId: varchar('item_id', { length: 255 }).notNull().references(() => items.id, { onDelete: 'cascade' }),
  label: text('label').notNull(),
  value: text('value').notNull(),
  valueType: varchar('value_type', { length: 50 }).notNull(),
}, (table) => [
  index('item_labelled_values_item_id_idx').on(table.itemId),
]);

export const recordAttachments = pgTable('record_attachments', {
  id: varchar('id', { length: 255 }).primaryKey(),
  recordId: varchar('record_id', { length: 255 }).notNull().references(() => records.id, { onDelete: 'cascade' }),
  userId: varchar('user_id', { length: 255 }).notNull().default('default'),
  filename: text('filename').notNull(),
  originalFilename: text('original_filename').notNull(),
  mimeType: varchar('mime_type', { length: 255 }).notNull(),
  size: integer('size').notNull(),
  url: text('url').notNull(),
  isImage: boolean('is_image').notNull(),
  createdAt: timestamp('created_at', { mode: 'string' }).notNull().defaultNow(),
}, (table) => [
  index('record_attachments_record_id_idx').on(table.recordId),
]);

export const itemAttachments = pgTable('item_attachments', {
  id: varchar('id', { length: 255 }).primaryKey(),
  itemId: varchar('item_id', { length: 255 }).notNull().references(() => items.id, { onDelete: 'cascade' }),
  filename: text('filename').notNull(),
  originalFilename: text('original_filename').notNull(),
  mimeType: varchar('mime_type', { length: 255 }).notNull(),
  size: integer('size').notNull(),
  url: text('url').notNull(),
  isImage: boolean('is_image').notNull(),
  createdAt: timestamp('created_at', { mode: 'string' }).notNull().defaultNow(),
}, (table) => [
  index('item_attachments_item_id_idx').on(table.itemId),
]);

export const users = pgTable('users', {
  id: varchar('id', { length: 255 }).primaryKey(),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamp('created_at', { mode: 'string' }).notNull().defaultNow(),
});

export const sessions = pgTable('sessions', {
  token: varchar('token', { length: 128 }).primaryKey(),
  userId: varchar('user_id', { length: 255 }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { mode: 'string' }).notNull(),
  createdAt: timestamp('created_at', { mode: 'string' }).notNull().defaultNow(),
});

export const recordsRelations = relations(records, ({ many }) => ({
  items: many(items),
}));

export const itemsRelations = relations(items, ({ one, many }) => ({
  record: one(records, {
    fields: [items.recordId],
    references: [records.id],
  }),
  labelledValues: many(itemLabelledValues),
  attachments: many(itemAttachments),
}));

export const smsIngestionLogs = pgTable('sms_ingestion_logs', {
  id: varchar('id', { length: 255 }).primaryKey(),
  userId: varchar('user_id', { length: 255 }).notNull().default('default'),
  rawSms: text('raw_sms').notNull(),
  senderId: varchar('sender_id', { length: 255 }),
  parsedAmount: integer('parsed_amount'),
  parsedMerchant: varchar('parsed_merchant', { length: 255 }),
  parsedType: varchar('parsed_type', { length: 50 }),
  source: varchar('source', { length: 50 }),
  status: varchar('status', { length: 50 }).notNull().default('PENDING'), // PENDING, MAPPED, REJECTED
  createdAt: timestamp('created_at', { mode: 'string' }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { mode: 'string' }).notNull().defaultNow(),
});
