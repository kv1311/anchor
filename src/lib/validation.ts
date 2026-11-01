import { z } from 'zod';
import { RRule } from '../services/rrule.ts';

// Parse & validate an RFC 5545 RRULE string (normalized uppercase, no spaces).
export const rruleSchema = z.string().transform((val) => {
  const v = (val || '').trim();
  if (!v) return '';
  try {
    RRule.fromString(v);
  } catch {
    throw new Error(`Invalid RRULE: "${v}"`);
  }
  return v.toUpperCase().replace(/\s+/g, '');
});

// Shared base shapes corresponding to the DB schema
export const tagSchema = z.string();

export const labelledValueSchema = z.object({
  id: z.string().default(''),
  label: z.string().min(1, 'Label is required'),
  value: z.string().min(1, 'Value is required'),
  valueType: z.any(),
});

export const attachmentSchema = z.object({
  id: z.string().default(''),
  filename: z.string(),
  originalFilename: z.string(),
  mimeType: z.string(),
  size: z.number(),
  url: z.string(),
  isImage: z.boolean(),
  createdAt: z.string().default(''),
});

// Records Validation
export const createRecordSchema = z.object({
  properties: z.array(labelledValueSchema).optional(),
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  tags: z.array(tagSchema).default([]),
  targetRecordId: z.string().optional(),
  coverImage: z.string().optional(),
});

export const updateRecordSchema = createRecordSchema.partial();

// Items Validation
export const createItemSchema = z.object({
  recordId: z.string().min(1, 'Record ID is required'),
  title: z.string().min(1, 'Title is required'),
  occurrenceDate: z.string().min(1, 'Occurrence Date is required'),
  description: z.string().optional(),
  labelledValues: z.array(labelledValueSchema).default([]),
  attachments: z.array(attachmentSchema).default([]),
  tags: z.array(tagSchema).default([]),
  targetRecordId: z.string().optional(),
  reminderDate: z.string().optional(),
  rrule: rruleSchema.optional(),
});

export const updateItemSchema = createItemSchema.partial().extend({
  recordId: z.string().optional(),
});
