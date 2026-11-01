import { db } from '../db/index.ts';
import { records, items, itemLabelledValues, itemAttachments } from '../db/schema.ts';
import { eq, desc, inArray } from 'drizzle-orm';
import { Item, LabelledValue, Attachment } from '../types.ts';
import { memoryState } from '../data/memory.ts';

const useDb = !!process.env.DATABASE_URL;

export class ItemRepository {
  async getAllByRecordId(recordId: string, limit?: number): Promise<Item[]> {
    if (!useDb) {
      let filtered = memoryState.items.filter(i => i.recordId === recordId).sort((a, b) => new Date(b.occurrenceDate).getTime() - new Date(a.occurrenceDate).getTime());
      if (limit) {
        filtered = filtered.slice(0, limit);
      }
      return filtered;
    }
    let query = db.select().from(items).where(eq(items.recordId, recordId)).orderBy(desc(items.occurrenceDate));
    if (limit) {
      query = query.limit(limit) as any;
    }
    const allItems = await query;
    return this.mapItemsWithRelations(allItems);
  }

  async getAll(userId: string = 'default'): Promise<Item[]> {
    if (!useDb) {
      const userRecordIds = memoryState.records.filter(r => r.userId === userId).map(r => r.id);
      return memoryState.items
        .filter(i => userRecordIds.includes(i.recordId))
        .sort((a, b) => new Date(b.occurrenceDate).getTime() - new Date(a.occurrenceDate).getTime());
    }
    
    const userRecords = await db.select({ id: records.id }).from(records).where(eq(records.userId, userId));
    const userRecordIds = userRecords.map(r => r.id);
    
    if (userRecordIds.length === 0) return [];
    
    const allItems = await db.select().from(items).where(inArray(items.recordId, userRecordIds)).orderBy(desc(items.occurrenceDate));
    return this.mapItemsWithRelations(allItems);
  }

  async getById(id: string, userId: string = 'default'): Promise<Item | null> {
    if (!useDb) {
      const item = memoryState.items.find(i => i.id === id);
      if (!item) return null;
      const record = memoryState.records.find(r => r.id === item.recordId && r.userId === userId);
      return record ? item : null;
    }

    const result = await db.select().from(items).where(eq(items.id, id)).limit(1);
    if (!result.length) return null;
    const mapped = await this.mapItemsWithRelations(result);
    return mapped[0];
  }

  async create(data: Partial<Item>): Promise<Item> {
    const id = `item_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    if (!useDb) {
      const newItem: Item = {
        id,
        recordId: data.recordId!,
        title: data.title!,
        occurrenceDate: data.occurrenceDate!,
        description: data.description,
        tags: data.tags || [],
        targetRecordId: data.targetRecordId || null,
        reminderDate: data.reminderDate,
        rrule: data.rrule,
        labelledValues: (data.labelledValues || []).map(lv => ({ ...lv, id: lv.id || `lv_${Date.now()}` })),
        attachments: (data.attachments || []).map(att => ({ ...att, id: att.id || `att_${Date.now()}` })),
        createdAt: now,
        updatedAt: now,
      };
      memoryState.items.push(newItem);
      
      const record = memoryState.records.find(r => r.id === data.recordId);
      if (record) record.updatedAt = now;
      
      return newItem;
    }
    
    try {
      return await db.transaction(async (tx) => {
        // 1. Insert item
        const newItem = await tx.insert(items).values({
        id,
        recordId: data.recordId!,
        title: data.title!,
        occurrenceDate: data.occurrenceDate!,
        description: data.description || null,
        tags: data.tags || [],
        targetRecordId: data.targetRecordId || null,
        reminderDate: data.reminderDate || null,
        rrule: data.rrule || null,
      }).returning();

      // 2. Insert labelled values
      const labelledValues: LabelledValue[] = data.labelledValues || [];
      if (labelledValues.length > 0) {
        const lvData = labelledValues.map(lv => ({
          id: lv.id || `lv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          itemId: id,
          label: lv.label,
          value: lv.value,
          valueType: lv.valueType,
        }));
        await tx.insert(itemLabelledValues).values(lvData);
      }

      // 3. Insert attachments
      const attachments: Attachment[] = data.attachments || [];
      if (attachments.length > 0) {
        const attData = attachments.map(att => ({
          id: att.id || `att_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          itemId: id,
          filename: att.filename,
          originalFilename: att.originalFilename,
          mimeType: att.mimeType,
          size: att.size,
          url: att.url,
          isImage: att.isImage,
          createdAt: att.createdAt || new Date().toISOString(),
        }));
        await tx.insert(itemAttachments).values(attData);
      }

      // 4. Update record timestamp
        await tx.update(records)
          .set({ updatedAt: new Date().toISOString() })
          .where(eq(records.id, data.recordId!));

        const mapped = await this.mapItemsWithRelations(newItem, tx);
        return mapped[0];
      });
    } catch (e) {
      console.warn("DB query failed, falling back to memory:", e);
      const newItem: Item = {
        id,
        recordId: data.recordId!,
        title: data.title!,
        occurrenceDate: data.occurrenceDate!,
        description: data.description,
        tags: data.tags || [],
        targetRecordId: data.targetRecordId || null,
        reminderDate: data.reminderDate,
        rrule: data.rrule,
        labelledValues: (data.labelledValues || []).map(lv => ({ ...lv, id: lv.id || `lv_${Date.now()}` })),
        attachments: (data.attachments || []).map(att => ({ ...att, id: att.id || `att_${Date.now()}` })),
        createdAt: now,
        updatedAt: now,
      };
      memoryState.items.push(newItem);
      
      const record = memoryState.records.find(r => r.id === data.recordId);
      if (record) record.updatedAt = now;
      
      return newItem;
    }
  }

  async update(id: string, data: Partial<Item>): Promise<Item | null> {
    const now = new Date().toISOString();
    
    if (!useDb) {
      const idx = memoryState.items.findIndex(i => i.id === id);
      if (idx === -1) return null;
      const existing = memoryState.items[idx];
      
      const updated: Item = {
        ...existing,
        title: data.title !== undefined ? data.title : existing.title,
        occurrenceDate: data.occurrenceDate !== undefined ? data.occurrenceDate : existing.occurrenceDate,
        description: data.description !== undefined ? data.description : existing.description,
        tags: data.tags !== undefined ? data.tags : existing.tags,
        targetRecordId: data.targetRecordId !== undefined ? data.targetRecordId : existing.targetRecordId,
        reminderDate: data.reminderDate !== undefined ? data.reminderDate : existing.reminderDate,
        rrule: data.rrule !== undefined ? data.rrule : existing.rrule,
        updatedAt: now,
      };
      
      if (data.labelledValues) updated.labelledValues = data.labelledValues.map(lv => ({ ...lv, id: lv.id || `lv_${Date.now()}` }));
      if (data.attachments) updated.attachments = data.attachments.map(att => ({ ...att, id: att.id || `att_${Date.now()}` }));
      
      memoryState.items[idx] = updated;
      
      const record = memoryState.records.find(r => r.id === updated.recordId);
      if (record) record.updatedAt = now;
      
      return updated;
    }

    try {
      return await db.transaction(async (tx) => {
        const existing = await tx.select().from(items).where(eq(items.id, id)).limit(1);
      if (!existing.length) return null;
      
      const updateData: any = { updatedAt: now };
      if (data.title !== undefined) updateData.title = data.title;
      if (data.occurrenceDate !== undefined) updateData.occurrenceDate = data.occurrenceDate;
      if (data.description !== undefined) updateData.description = data.description;
      if (data.tags !== undefined) updateData.tags = data.tags;
      if (data.reminderDate !== undefined) updateData.reminderDate = data.reminderDate === '' ? null : data.reminderDate;
      if (data.rrule !== undefined) updateData.rrule = data.rrule === '' ? null : data.rrule;
      
      const result = await tx.update(items)
        .set(updateData)
        .where(eq(items.id, id))
        .returning();

      if (data.labelledValues !== undefined) {
        await tx.delete(itemLabelledValues).where(eq(itemLabelledValues.itemId, id));
        if (data.labelledValues.length > 0) {
          const lvData = data.labelledValues.map(lv => ({
            id: lv.id || `lv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            itemId: id,
            label: lv.label,
            value: lv.value,
            valueType: lv.valueType,
          }));
          await tx.insert(itemLabelledValues).values(lvData);
        }
      }

      if (data.attachments !== undefined) {
        await tx.delete(itemAttachments).where(eq(itemAttachments.itemId, id));
        if (data.attachments.length > 0) {
          const attData = data.attachments.map(att => ({
            id: att.id || `att_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            itemId: id,
            filename: att.filename,
            originalFilename: att.originalFilename,
            mimeType: att.mimeType,
            size: att.size,
            url: att.url,
            isImage: att.isImage,
            createdAt: att.createdAt || new Date().toISOString(),
          }));
          await tx.insert(itemAttachments).values(attData);
        }
      }

        await tx.update(records)
          .set({ updatedAt: now })
          .where(eq(records.id, existing[0].recordId));

        const mapped = await this.mapItemsWithRelations(result, tx);
        return mapped[0];
      });
    } catch (e) {
      console.warn("DB query failed, falling back to memory:", e);
      const idx = memoryState.items.findIndex(i => i.id === id);
      if (idx === -1) return null;
      const existing = memoryState.items[idx];
      
      const updated: Item = {
        ...existing,
        title: data.title !== undefined ? data.title : existing.title,
        occurrenceDate: data.occurrenceDate !== undefined ? data.occurrenceDate : existing.occurrenceDate,
        description: data.description !== undefined ? data.description : existing.description,
        tags: data.tags !== undefined ? data.tags : existing.tags,
        targetRecordId: data.targetRecordId !== undefined ? data.targetRecordId : existing.targetRecordId,
        reminderDate: data.reminderDate !== undefined ? data.reminderDate : existing.reminderDate,
        rrule: data.rrule !== undefined ? data.rrule : existing.rrule,
        updatedAt: now,
      };
      
      if (data.labelledValues) updated.labelledValues = data.labelledValues.map(lv => ({ ...lv, id: lv.id || `lv_${Date.now()}` }));
      if (data.attachments) updated.attachments = data.attachments.map(att => ({ ...att, id: att.id || `att_${Date.now()}` }));
      
      memoryState.items[idx] = updated;
      
      const record = memoryState.records.find(r => r.id === updated.recordId);
      if (record) record.updatedAt = now;
      
      return updated;
    }
  }

  async delete(id: string): Promise<boolean> {
    if (!useDb) {
      const idx = memoryState.items.findIndex(i => i.id === id);
      if (idx === -1) return false;
      memoryState.items.splice(idx, 1);
      return true;
    }
    try {
      const result = await db.delete(items).where(eq(items.id, id)).returning({ id: items.id });
      return result.length > 0;
    } catch (e) {
      console.warn("DB query failed, falling back to memory:", e);
      const idx = memoryState.items.findIndex(i => i.id === id);
      if (idx === -1) return false;
      memoryState.items.splice(idx, 1);
      return true;
    }
  }

  private async mapItemsWithRelations(dbItems: any[], transaction: any = db): Promise<Item[]> {
    if (!dbItems.length) return [];
    
    const itemIds = dbItems.map(i => i.id);
    
    // In Drizzle, we could use `inArray` but for simplicity in map:
    const allLvs = await transaction.select().from(itemLabelledValues).where(inArray(itemLabelledValues.itemId, itemIds));
    const allAtts = await transaction.select().from(itemAttachments).where(inArray(itemAttachments.itemId, itemIds));

    return dbItems.map(i => {
      const lvs = allLvs.filter((lv: any) => lv.itemId === i.id).map((lv: any) => ({
        id: lv.id,
        label: lv.label,
        value: lv.value,
        valueType: lv.valueType,
      }));
      const atts = allAtts.filter((a: any) => a.itemId === i.id).map((a: any) => ({
        id: a.id,
        filename: a.filename,
        originalFilename: a.originalFilename,
        mimeType: a.mimeType,
        size: a.size,
        url: a.url,
        isImage: a.isImage,
        createdAt: a.createdAt,
      }));

      return {
        ...i,
        tags: i.tags || [],
        labelledValues: lvs,
        attachments: atts,
      } as Item;
    });
  }
}

export const itemRepository = new ItemRepository();
