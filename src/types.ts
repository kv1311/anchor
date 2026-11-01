export type ValueType = 
  | 'Text' 
  | 'Long text'
  | 'Number' 
  | 'Currency' 
  | 'Date' 
  | 'Date and time' 
  | 'Boolean' 
  | 'URL' 
  | 'Masked text';

export interface LabelledValue {
  id: string;
  label: string;
  value: string;
  valueType: ValueType;
}

export interface Attachment {
  id: string;
  filename: string;
  originalFilename: string;
  mimeType: string;
  size: number; // in bytes
  url: string;
  isImage: boolean;
  createdAt: string;
}

export interface Item {
  id: string;
  recordId: string;
  title: string;
  occurrenceDate: string; // ISO format: e.g., 2026-03-15T10:30:00
  description?: string;
  labelledValues: LabelledValue[];
  attachments: Attachment[];
  tags: string[];
  targetRecordId?: string;
  reminderDate?: string; // ISO format or YYYY-MM-DD
  rrule?: string; // RFC 5545 recurrence rule, e.g. "FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=6"
  createdAt: string;
  updatedAt: string;
}

export interface Record {
  id: string;
  userId: string;
  name: string;
  description?: string;
  tags: string[];
  coverImage?: string;
  createdAt: string;
  updatedAt: string;
  // Computed fields when returned in views
  itemsCount?: number;
  lastItemDate?: string;
  balance?: number;
  creditLimit?: number;
  properties?: LabelledValue[];
}

export interface SearchResultMatch {
  field: string;
  snippet: string;
}

export interface SearchResult {
  record: Record;
  item?: Item;
  matches: SearchResultMatch[];
  type: 'record' | 'item' | 'labelled_value' | 'attachment' | 'tag';
}

export interface RecordFormData {
  name: string;
  userId?: string;
  description?: string;
  tags: string[];
  coverImage?: string;
  properties?: LabelledValue[];
}

export interface ItemFormData {
  recordId: string;
  title: string;
  occurrenceDate: string;
  description?: string;
  labelledValues: LabelledValue[];
  attachments: Attachment[];
  tags: string[];
  targetRecordId?: string;
  reminderDate?: string;
  rrule?: string; // RFC 5545 recurrence rule paired with reminderDate
}
