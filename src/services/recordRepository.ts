import { db } from '../db/index.ts';
import { records, items, itemLabelledValues, itemAttachments } from '../db/schema.ts';
import { eq, and } from 'drizzle-orm';
import { Record } from '../types.ts';
import { memoryState } from '../data/memory.ts';

const useDb = !!process.env.DATABASE_URL;

export class RecordRepository {
  async getAll(userId: string = 'default'): Promise<Record[]> {
    if (!useDb) {
      return memoryState.records.filter(r => r.userId === userId);
    }
    try {
      const allRecords = await db.select().from(records).where(eq(records.userId, userId));
      return allRecords.map(r => ({
        ...r,
        tags: r.tags || [],
      })) as Record[];
    } catch (e) {
      console.warn('DB query failed, falling back to memory', e);
      return memoryState.records.filter(r => r.userId === userId);
    }
  }

  async getById(id: string, userId: string = 'default'): Promise<Record | null> {
    if (!useDb) {
      return memoryState.records.find(r => r.id === id && r.userId === userId) || null;
    }
    try {
      const result = await db.select().from(records).where(and(eq(records.id, id), eq(records.userId, userId))).limit(1);
      if (!result.length) return null;
      const r = result[0];
      return {
        ...r,
        tags: r.tags || [],
      } as Record;
    } catch (e) {
      console.warn('DB query failed, falling back to memory', e);
      return memoryState.records.find(r => r.id === id && r.userId === userId) || null;
    }
  }

  async create(data: Partial<Record>, userId: string = 'default'): Promise<Record> {
    const id = `rec_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();
    
    if (!useDb) {
      const newRec: Record = {
        id,
        userId: data.userId || userId,
        name: data.name!,
        description: data.description,
        tags: data.tags || [],
        coverImage: data.coverImage,
        createdAt: now,
        updatedAt: now,
      };
      memoryState.records.push(newRec);
      return newRec;
    }
    try {
      const result = await db.insert(records).values({
        id,
        userId: data.userId || userId,
        name: data.name!,
        description: data.description || null,
        tags: data.tags || [],
        coverImage: data.coverImage || null,
      }).returning();
      
      return {
        ...result[0],
        tags: result[0].tags || [],
      } as Record;
    } catch (e) {
      console.warn('DB query failed, falling back to memory', e);
      const newRec: Record = {
        id,
        userId: data.userId || userId,
        name: data.name!,
        description: data.description,
        tags: data.tags || [],
        coverImage: data.coverImage,
        createdAt: now,
        updatedAt: now,
      };
      memoryState.records.push(newRec);
      return newRec;
    }
  }

  async update(id: string, data: Partial<Record>, userId: string = 'default'): Promise<Record | null> {
    const now = new Date().toISOString();
    
    if (!useDb) {
      const idx = memoryState.records.findIndex(r => r.id === id && r.userId === userId);
      if (idx === -1) return null;
      const rec = memoryState.records[idx];
      memoryState.records[idx] = {
        ...rec,
        ...data,
        updatedAt: now,
        id: rec.id, // ensure ID doesn't change
        userId: rec.userId, // ensure user doesn't change
      };
      return memoryState.records[idx];
    }
    try {
      const updateData: any = {
        updatedAt: now,
      };
      if (data.name !== undefined) updateData.name = data.name;
      if (data.description !== undefined) updateData.description = data.description;
      if (data.tags !== undefined) updateData.tags = data.tags;
      if (data.coverImage !== undefined) updateData.coverImage = data.coverImage;
      const result = await db.update(records)
        .set(updateData)
        .where(and(eq(records.id, id), eq(records.userId, userId)))
        .returning();
      if (!result.length) return null;
      return {
        ...result[0],
        tags: result[0].tags || [],
      } as Record;
    } catch (e) {
      console.warn('DB query failed, falling back to memory', e);
      const idx = memoryState.records.findIndex(r => r.id === id && r.userId === userId);
      if (idx === -1) return null;
      const rec = memoryState.records[idx];
      memoryState.records[idx] = {
        ...rec,
        ...data,
        updatedAt: now,
        id: rec.id,
        userId: rec.userId,
      };
      return memoryState.records[idx];
    }
  }

  async delete(id: string, userId: string = 'default'): Promise<boolean> {
    if (!useDb) {
      const initialLen = memoryState.records.length;
      memoryState.records = memoryState.records.filter(r => !(r.id === id && r.userId === userId));
      if (memoryState.records.length < initialLen) {
        memoryState.items = memoryState.items.filter(i => i.recordId !== id);
      }
      return memoryState.records.length < initialLen;
    }
    try {
      const result = await db.delete(records).where(and(eq(records.id, id), eq(records.userId, userId))).returning({ id: records.id });
      return result.length > 0;
    } catch (e) {
      console.warn('DB query failed, falling back to memory', e);
      const initialLen = memoryState.records.length;
      memoryState.records = memoryState.records.filter(r => !(r.id === id && r.userId === userId));
      if (memoryState.records.length < initialLen) {
        memoryState.items = memoryState.items.filter(i => i.recordId !== id);
      }
      return memoryState.records.length < initialLen;
    }
  }
}

export const recordRepository = new RecordRepository();
