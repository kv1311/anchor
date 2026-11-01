import { db } from '../db/index.ts';
import { recordAttachments } from '../db/schema.ts';
import { eq, and, desc, inArray } from 'drizzle-orm';
import { Attachment } from '../types.ts';
import { memoryState } from '../data/memory.ts';

const useDb = !!process.env.DATABASE_URL;

export class RecordAttachmentRepository {
  async createMany(recordId: string, userId: string, attachments: Attachment[]): Promise<Attachment[]> {
    if (attachments.length === 0) return attachments;

    if (!useDb) {
      const now = new Date().toISOString();
      const saved = attachments.map(att => ({ ...att, recordId, userId, createdAt: att.createdAt || now }));
      memoryState.recordAttachments = memoryState.recordAttachments || [];
      memoryState.recordAttachments.push(...saved);
      return saved;
    }

    try {
      await db.insert(recordAttachments).values(attachments.map(att => ({
        id: att.id,
        recordId,
        userId,
        filename: att.filename,
        originalFilename: att.originalFilename,
        mimeType: att.mimeType,
        size: att.size,
        url: att.url,
        isImage: att.isImage,
        createdAt: att.createdAt || new Date().toISOString(),
      })));
      return attachments;
    } catch (e) {
      console.warn('DB query failed, falling back to memory:', e);
      const now = new Date().toISOString();
      const saved = attachments.map(att => ({ ...att, recordId, userId, createdAt: att.createdAt || now }));
      memoryState.recordAttachments = memoryState.recordAttachments || [];
      memoryState.recordAttachments.push(...saved);
      return saved;
    }
  }

  async getByRecord(recordId: string, userId: string): Promise<Attachment[]> {
    if (!useDb) {
      return (memoryState.recordAttachments || []).filter(a => a.recordId === recordId && a.userId === userId);
    }
    try {
      const rows = await db.select().from(recordAttachments)
        .where(and(eq(recordAttachments.recordId, recordId), eq(recordAttachments.userId, userId)))
        .orderBy(desc(recordAttachments.createdAt));
      return rows.map(r => ({
        id: r.id,
        filename: r.filename,
        originalFilename: r.originalFilename,
        mimeType: r.mimeType,
        size: r.size,
        url: r.url,
        isImage: r.isImage,
        createdAt: r.createdAt,
      }));
    } catch (e) {
      console.warn('DB query failed, falling back to memory:', e);
      return (memoryState.recordAttachments || []).filter(a => a.recordId === recordId && a.userId === userId);
    }
  }

  async remove(recordId: string, attachmentId: string, userId: string): Promise<boolean> {
    if (!useDb) {
      const initialLen = memoryState.recordAttachments.length;
      memoryState.recordAttachments = memoryState.recordAttachments
        .filter(a => !(a.id === attachmentId && a.recordId === recordId && a.userId === userId));
      return memoryState.recordAttachments.length < initialLen;
    }
    try {
      const result = await db.delete(recordAttachments)
        .where(and(
          eq(recordAttachments.id, attachmentId),
          eq(recordAttachments.recordId, recordId),
          eq(recordAttachments.userId, userId),
        ))
        .returning({ id: recordAttachments.id });
      return result.length > 0;
    } catch (e) {
      console.warn('DB query failed, falling back to memory:', e);
      const initialLen = memoryState.recordAttachments.length;
      memoryState.recordAttachments = memoryState.recordAttachments
        .filter(a => !(a.id === attachmentId && a.recordId === recordId && a.userId === userId));
      return memoryState.recordAttachments.length < initialLen;
    }
  }

  async removeByIds(recordId: string, userId: string, ids: string[]): Promise<void> {
    if (!ids.length) return;
    if (!useDb) {
      memoryState.recordAttachments = (memoryState.recordAttachments || [])
        .filter(a => !(a.recordId === recordId && a.userId === userId && ids.includes(a.id)));
      return;
    }
    try {
      await db.delete(recordAttachments).where(and(
        eq(recordAttachments.recordId, recordId),
        eq(recordAttachments.userId, userId),
        inArray(recordAttachments.id, ids),
      ));
    } catch (e) {
      console.warn('DB query failed, falling back to memory:', e);
      memoryState.recordAttachments = (memoryState.recordAttachments || [])
        .filter(a => !(a.recordId === recordId && a.userId === userId && ids.includes(a.id)));
    }
  }

  async removeByRecord(recordId: string, userId: string): Promise<void> {
    if (!useDb) {
      memoryState.recordAttachments = (memoryState.recordAttachments || [])
        .filter(a => !(a.recordId === recordId && a.userId === userId));
      return;
    }
    try {
      await db.delete(recordAttachments).where(and(
        eq(recordAttachments.recordId, recordId),
        eq(recordAttachments.userId, userId),
      ));
    } catch (e) {
      console.warn('DB query failed, falling back to memory:', e);
      memoryState.recordAttachments = (memoryState.recordAttachments || [])
        .filter(a => !(a.recordId === recordId && a.userId === userId));
    }
  }
}

export const recordAttachmentRepository = new RecordAttachmentRepository();
