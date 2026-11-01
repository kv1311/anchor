import { eq } from 'drizzle-orm';
import { smsIngestionLogs, users, sessions } from './src/db/schema.ts';
import { db } from './src/db/index.ts';
import crypto from 'crypto';
import express from 'express';
import path from 'path';
import fs from 'fs';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import asyncHandler from 'express-async-handler';
import 'dotenv/config';

import { recordRepository } from './src/services/recordRepository.ts';
import { itemRepository } from './src/services/itemRepository.ts';
import { recordAttachmentRepository } from './src/services/recordAttachmentRepository.ts';
import { createRecordSchema, updateRecordSchema, createItemSchema, updateItemSchema } from './src/lib/validation.ts';
import { SearchResult } from './src/types.ts';
import { memoryState } from './src/data/memory.ts';
import { startNotificationScheduler } from './src/services/notificationService.ts';
import { buildRemindersIcs } from './src/services/recurrence.ts';

const app = express();
const PORT = 3000;

app.use(express.json());

// Middleware to extract user ID
app.use((req: any, res, next) => {
  req.userId = req.headers['x-user-id'] || 'default';
  next();
});

// Support serving under a base path (e.g. /anchor). Strips the prefix so the
// existing routes (API + static) keep working unchanged. Unprefixed requests
// (e.g. internal localhost calls) pass through untouched.
const APP_BASE_PATH = (process.env.APP_BASE_PATH || '/anchor').replace(/\/+$/, '');
if (APP_BASE_PATH) {
  app.use((req: any, _res, next) => {
    if (req.url === APP_BASE_PATH || req.url.startsWith(APP_BASE_PATH + '/')) {
      const stripped = req.url.slice(APP_BASE_PATH.length) || '/';
      req.url = stripped;
      req.originalUrl = stripped;
      req.baseUrl = '';
    }
    next();
  });
}

// Set up file uploads
const upload = multer({ dest: 'uploads/' });

// Detect the content type from magic bytes (uploaded files have no extension).
function detectContentType(filePath: string): string {
  const buf = Buffer.alloc(12);
  const fd = fs.openSync(filePath, 'r');
  try {
    fs.readSync(fd, buf, 0, 12, 0);
  } finally {
    fs.closeSync(fd);
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) return 'image/gif';
  if (buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
      buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50) return 'image/webp';
  if (buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46) return 'application/pdf';
  return 'application/octet-stream';
}

app.use('/api/uploads', (req, res, next) => {
  const filename = path.basename(req.path);
  const filePath = path.join('uploads', filename);
  if (req.method === 'GET' && filename && fs.existsSync(filePath)) {
    res.setHeader('Content-Type', detectContentType(filePath));
  }
  next();
});
app.use('/api/uploads', express.static('uploads'));

// ---------- Authentication (email + password, token sessions) ----------
const useDb = !!process.env.DATABASE_URL;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  try {
    const candidate = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hash, 'hex');
    return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
  } catch {
    return false;
  }
}

async function createSession(userId: string): Promise<string> {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  if (useDb) {
    await db.insert(sessions).values({ token, userId, expiresAt, createdAt: new Date().toISOString() });
  } else {
    memoryState.sessions = memoryState.sessions || [];
    memoryState.sessions.push({ token, userId, expiresAt, createdAt: new Date().toISOString() });
  }
  return token;
}

async function getSession(token: string) {
  if (useDb) {
    const rows = await db.select().from(sessions).where(eq(sessions.token, token)).limit(1);
    return rows[0] || null;
  }
  return (memoryState.sessions || []).find((s: any) => s.token === token) || null;
}

async function destroySession(token: string) {
  if (useDb) {
    await db.delete(sessions).where(eq(sessions.token, token));
  } else {
    memoryState.sessions = (memoryState.sessions || []).filter((s: any) => s.token !== token);
  }
}

async function requireAuth(req: any, res: any, next: any) {
  // The SMS receive endpoint is public so phone forwarder apps can reach it.
  if (req.path.startsWith('/ingest/sms') && req.method === 'POST') return next();
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const session = await getSession(token);
  if (!session || new Date(session.expiresAt).getTime() < Date.now()) {
    res.status(401).json({ error: 'Session expired or invalid' });
    return;
  }
  req.userId = session.userId;
  req.sessionToken = token;
  next();
}

function extractToken(req: any): string {
  const auth = req.headers.authorization || '';
  return auth.startsWith('Bearer ') ? auth.slice(7) : '';
}

// POST /api/auth/register
app.post('/api/auth/register', asyncHandler(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Enter a valid email address' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters' });
    return;
  }
  if (useDb) {
    const existing = await db.select({ id: users.id }).from(users).where(eq(users.id, email)).limit(1);
    if (existing.length > 0) {
      res.status(409).json({ error: 'An account with this email already exists' });
      return;
    }
    await db.insert(users).values({ id: email, passwordHash: hashPassword(password), createdAt: new Date().toISOString() });
  } else {
    memoryState.users = memoryState.users || [];
    if (memoryState.users.some((u: any) => u.id === email)) {
      res.status(409).json({ error: 'An account with this email already exists' });
      return;
    }
    memoryState.users.push({ id: email, passwordHash: hashPassword(password), createdAt: new Date().toISOString() });
  }
  const token = await createSession(email);
  res.status(201).json({ token, user: { email } });
}));

// POST /api/auth/login
app.post('/api/auth/login', asyncHandler(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  let stored: string | null = null;
  if (useDb) {
    const rows = await db.select().from(users).where(eq(users.id, email)).limit(1);
    stored = rows[0]?.passwordHash ?? null;
  } else {
    stored = (memoryState.users || []).find((u: any) => u.id === email)?.passwordHash ?? null;
  }
  if (!stored || !verifyPassword(password, stored)) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }
  const token = await createSession(email);
  res.json({ token, user: { email } });
}));

// POST /api/auth/logout
app.post('/api/auth/logout', asyncHandler(async (req, res) => {
  const token = extractToken(req);
  if (token) await destroySession(token);
  res.json({ success: true });
}));

// GET /api/auth/me
app.get('/api/auth/me', asyncHandler(async (req, res) => {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const session = await getSession(token);
  if (!session || new Date(session.expiresAt).getTime() < Date.now()) {
    res.status(401).json({ error: 'Session expired or invalid' });
    return;
  }
  res.json({ user: { email: session.userId } });
}));

// Protect the rest of the API with a session token.
app.use('/api', requireAuth);

// GET /api/records - List all records
app.get('/api/records', asyncHandler(async (req: any, res) => {
  const records = await recordRepository.getAll(req.userId);
  // Compute itemsCount and lastItemDate for each record
  for (const record of records) {
    const items = await itemRepository.getAllByRecordId(record.id);
    record.itemsCount = items.length;
    const settingsItem = items.find(it => it.title === 'Account Settings');
    if (settingsItem) record.properties = settingsItem.labelledValues;
    if (items.length > 0) {
      record.lastItemDate = items.reduce((latest, current) => 
        new Date(current.occurrenceDate).getTime() > new Date(latest.occurrenceDate).getTime() ? current : latest
      ).occurrenceDate;
    }
  }
  // Sort alphabetically by name
  records.sort((a, b) => a.name.localeCompare(b.name));
  res.json(records);
}));

// GET /api/records/:id - Get single record
app.get('/api/records/:id', asyncHandler(async (req: any, res) => {
  const record = await recordRepository.getById(req.params.id, req.userId);
  if (!record) {
    res.status(404).json({ error: 'Record not found' });
    return;
  }
  const items = await itemRepository.getAllByRecordId(record.id);
  record.itemsCount = items.length;
  const settingsItem = items.find(it => it.title === 'Account Settings');
  if (settingsItem) record.properties = settingsItem.labelledValues;
  if (items.length > 0) {
    record.lastItemDate = items.reduce((latest, current) => 
      new Date(current.occurrenceDate).getTime() > new Date(latest.occurrenceDate).getTime() ? current : latest
    ).occurrenceDate;
  }
  res.json(record);
}));

// POST /api/records - Create new record
app.post('/api/records', asyncHandler(async (req: any, res) => {
  const data = createRecordSchema.parse(req.body);
  const newRecord = await recordRepository.create({ ...data, userId: req.userId }, req.userId);
  newRecord.itemsCount = 0;
  res.status(201).json(newRecord);
}));

// PUT /api/records/:id - Update record
app.put('/api/records/:id', asyncHandler(async (req: any, res) => {
  const data = updateRecordSchema.parse(req.body);
  const updated = await recordRepository.update(req.params.id, data, req.userId);
  if (!updated) {
    res.status(404).json({ error: 'Record not found' });
    return;
  }

  if (data.properties) {
     const items = await itemRepository.getAllByRecordId(req.params.id);
     let settingsItem = items.find(it => it.title === 'Account Settings');
     if (!settingsItem) {
        if (data.properties.length > 0) {
           await itemRepository.create({
              recordId: req.params.id,
              title: 'Account Settings',
              occurrenceDate: new Date().toISOString(),
              labelledValues: data.properties
           });
        }
     } else {
        await itemRepository.update(settingsItem.id, {
           title: settingsItem.title,
           occurrenceDate: settingsItem.occurrenceDate,
           recordId: settingsItem.recordId,
           tags: settingsItem.tags || [],
           attachments: settingsItem.attachments || [],
           labelledValues: data.properties
        });
     }
     updated.properties = data.properties;
  }
  
  res.json(updated);
}));

// DELETE /api/records/:id - Delete record
app.delete('/api/records/:id', asyncHandler(async (req: any, res) => {
  const success = await recordRepository.delete(req.params.id, req.userId);
  if (!success) {
    res.status(404).json({ error: 'Record not found' });
    return;
  }
  await recordAttachmentRepository.removeByRecord(req.params.id, req.userId);
  res.json({ success: true, id: req.params.id });
}));

// GET /api/records/:recordId/items - Get items for a record
app.get('/api/records/:recordId/items', asyncHandler(async (req: any, res) => {
  const { recordId } = req.params;
  const { limit } = req.query;
  // Make sure user owns the record
  const record = await recordRepository.getById(recordId, req.userId);
  if (!record) {
    res.status(404).json({ error: 'Record not found' });
    return;
  }
  const items = await itemRepository.getAllByRecordId(recordId, limit ? Number(limit) : undefined);
  res.json(items);
}));

// GET /api/items/:id - Single item
app.get('/api/items/:id', asyncHandler(async (req: any, res) => {
  const item = await itemRepository.getById(req.params.id, req.userId);
  if (!item) {
    res.status(404).json({ error: 'Item not found' });
    return;
  }
  res.json(item);
}));

// POST /api/items - Create new item
app.post('/api/items', asyncHandler(async (req: any, res) => {
  const data = createItemSchema.parse(req.body);
  const record = await recordRepository.getById(data.recordId, req.userId);
  if (!record) {
    res.status(400).json({ error: 'Associated Record does not exist or you do not have permission.' });
    return;
  }
  const newItem = await itemRepository.create(data);

  // Consume any staged uploads that were attached to this item
  try {
    await recordAttachmentRepository.removeByIds(data.recordId, req.userId, (data.attachments || []).map(a => a.id));
  } catch (e) {
    console.warn('Failed to consume staged attachments:', e);
  }

  res.status(201).json(newItem);
}));

// PUT /api/items/:id - Update item
app.put('/api/items/:id', asyncHandler(async (req: any, res) => {
  const data = updateItemSchema.parse(req.body);
  const existing = await itemRepository.getById(req.params.id, req.userId);
  if (!existing) {
     res.status(404).json({ error: 'Item not found' });
     return;
  }
  const updated = await itemRepository.update(req.params.id, data);

  // Consume any staged uploads that were attached to this item
  try {
    await recordAttachmentRepository.removeByIds(data.recordId || existing.recordId, req.userId, (data.attachments || []).map(a => a.id));
  } catch (e) {
    console.warn('Failed to consume staged attachments:', e);
  }

  res.json(updated);
}));

// DELETE /api/items/:id - Delete item
app.delete('/api/items/:id', asyncHandler(async (req: any, res) => {
  const existing = await itemRepository.getById(req.params.id, req.userId);
  if (!existing) {
     res.status(404).json({ error: 'Item not found' });
     return;
  }
  const success = await itemRepository.delete(req.params.id);
  res.json({ success: true, id: req.params.id });
}));

// POST /api/upload - File upload route (optionally staged against a record)
app.post('/api/upload', upload.array('files', 100), asyncHandler(async (req: any, res) => {
  const files = req.files as Express.Multer.File[];
  if (!files || files.length === 0) {
    res.status(400).json({ error: 'No files uploaded.' });
    return;
  }

  const recordId = typeof req.body?.recordId === 'string' ? req.body.recordId : null;
  if (recordId) {
    const record = await recordRepository.getById(recordId, req.userId);
    if (!record) {
      res.status(404).json({ error: 'Record not found' });
      return;
    }
  }

  const attachments = files.map(file => {
    const isImg = file.mimetype.startsWith('image/');
    return {
      id: `att_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      filename: file.filename,
      originalFilename: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      url: `/api/uploads/${file.filename}`,
      isImage: isImg,
      createdAt: new Date().toISOString(),
    };
  });

  if (recordId) {
    await recordAttachmentRepository.createMany(recordId, req.userId, attachments);
  }

  res.json(attachments);
}));

// GET /api/records/:recordId/attachments - List staged (unattached) uploads for a record
app.get('/api/records/:recordId/attachments', asyncHandler(async (req: any, res) => {
  const { recordId } = req.params;
  const record = await recordRepository.getById(recordId, req.userId);
  if (!record) {
    res.status(404).json({ error: 'Record not found' });
    return;
  }
  const staged = await recordAttachmentRepository.getByRecord(recordId, req.userId);
  res.json(staged);
}));

// DELETE /api/records/:recordId/attachments/:attachmentId - Remove a staged upload
app.delete('/api/records/:recordId/attachments/:attachmentId', asyncHandler(async (req: any, res) => {
  const { recordId, attachmentId } = req.params;
  const removed = await recordAttachmentRepository.remove(recordId, attachmentId, req.userId);
  if (!removed) {
    res.status(404).json({ error: 'Attachment not found' });
    return;
  }
  res.json({ success: true });
}));

// GET /api/search - Global search
app.get('/api/search', asyncHandler(async (req: any, res) => {
  const q = (req.query.q as string || '').trim().toLowerCase();
  if (!q) {
    res.json([]);
    return;
  }
  
  const records = await recordRepository.getAll(req.userId);
  const items = await itemRepository.getAll(req.userId);
  
  const results: SearchResult[] = [];

  for (const record of records) {
    const recordMatches: { field: string; snippet: string }[] = [];
    if (record.name.toLowerCase().includes(q)) recordMatches.push({ field: 'Record Name', snippet: record.name });
    if (record.description?.toLowerCase().includes(q)) recordMatches.push({ field: 'Record Description', snippet: record.description });
    for (const tag of record.tags) {
      if (tag.toLowerCase().includes(q)) recordMatches.push({ field: 'Record Tag', snippet: `#${tag}` });
    }
    if (recordMatches.length > 0) {
      results.push({ record, matches: recordMatches, type: 'record' });
    }
  }

  for (const item of items) {
    const parentRecord = records.find(r => r.id === item.recordId);
    if (!parentRecord) continue;
    const itemMatches: { field: string; snippet: string }[] = [];
    if (item.title.toLowerCase().includes(q)) itemMatches.push({ field: 'Item Title', snippet: item.title });
    if (item.description?.toLowerCase().includes(q)) itemMatches.push({ field: 'Item Description', snippet: item.description });
    for (const tag of item.tags) {
      if (tag.toLowerCase().includes(q)) itemMatches.push({ field: 'Tag', snippet: `#${tag}` });
    }
    for (const lv of item.labelledValues) {
      if (lv.label.toLowerCase().includes(q) || lv.value.toLowerCase().includes(q)) {
        itemMatches.push({ field: `Label: ${lv.label}`, snippet: `${lv.label}: ${lv.value}` });
      }
    }
    for (const att of item.attachments) {
      if (att.originalFilename.toLowerCase().includes(q) || att.filename.toLowerCase().includes(q)) {
        itemMatches.push({ field: 'Attachment', snippet: att.originalFilename });
      }
    }
    if (itemMatches.length > 0) {
      results.push({ record: parentRecord, item, matches: itemMatches, type: 'item' });
    }
  }

  res.json(results);
}));

// GET /api/reminders - Get upcoming reminders
app.get('/api/reminders', asyncHandler(async (req: any, res) => {
  const records = await recordRepository.getAll(req.userId);
  const items = await itemRepository.getAll(req.userId);
  
  const itemsWithReminders = items
    .filter(item => {
      if (!item.reminderDate) return false;
      const parentRecord = records.find(r => r.id === item.recordId);
      return !!parentRecord;
    })
    .map(item => {
      const record = records.find(r => r.id === item.recordId)!;
      return { item, record };
    })
    .sort((a, b) => new Date(a.item.reminderDate!).getTime() - new Date(b.item.reminderDate!).getTime());
    
  res.json(itemsWithReminders);
}));

// GET /api/reminders.ics - iCalendar export of reminders (incl. recurring RRULEs)
app.get('/api/reminders.ics', asyncHandler(async (req: any, res) => {
  const records = await recordRepository.getAll(req.userId);
  const items = await itemRepository.getAll(req.userId);

  const entries = items
    .filter(item => !!item.reminderDate && !!records.find(r => r.id === item.recordId))
    .map(item => ({ item, record: records.find(r => r.id === item.recordId)! }));

  const ics = buildRemindersIcs(entries);
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="reminders.ics"');
  res.send(ics);
}));




// POST /api/ingest/sms (also exposed as POST /sms-endpoint)
// Receives raw SMS payloads forwarded by a phone app and stores them locally.
const ingestSmsHandler = asyncHandler(async (req: any, res) => {
  // A phone SMS forwarder app may send the body under different field names.
  const sms = String(req.body.text ?? req.body.body ?? req.body.msg ?? req.body.message ?? req.body.sms ?? '');
  const senderId = req.body.from ?? req.body.sender ?? req.body.number ?? req.body.address ?? req.body.senderId ?? req.body.sender ?? null;
  // User identification: header (set by internal callers) or query/body (for phone forwarder apps that can't set headers).
  req.userId = String(req.query.user ?? req.query.userId ?? req.body.userId ?? req.body.user ?? req.headers['x-user-id'] ?? 'default');
  // receivedStamp may arrive as epoch seconds or milliseconds.
  const rawStamp = req.body.receivedStamp ?? req.body.received_stamp ?? req.body.timestamp;
  let receivedAt = new Date();
  if (rawStamp != null) {
    const n = Number(rawStamp);
    if (Number.isFinite(n)) {
      receivedAt = new Date(n < 1e12 ? n * 1000 : n);
      if (isNaN(receivedAt.getTime())) receivedAt = new Date();
    }
  }

  if (!sms) {
    res.status(200).json({ status: 'IGNORED', reason: 'EMPTY', message: 'Ignored empty SMS payload.' });
    return;
  }

  // Store the raw SMS locally (no parsing, no LLM, no rule learning)
  const logId = `sms_log_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  const newLog = {
    id: logId,
    userId: req.userId || 'default',
    rawSms: sms,
    senderId: senderId || null,
    parsedAmount: null,
    parsedMerchant: null,
    parsedType: null,
    source: 'forwarder',
    status: 'RECEIVED',
    createdAt: receivedAt.toISOString(),
    updatedAt: receivedAt.toISOString(),
  };

  try {
    if (!!process.env.DATABASE_URL && db && smsIngestionLogs) {
      await db.insert(smsIngestionLogs).values(newLog);
    } else {
      memoryState.smsIngestionLogs = memoryState.smsIngestionLogs || [];
      memoryState.smsIngestionLogs.push(newLog);
    }
  } catch(e) {
    console.error('Failed to save to smsIngestionLogs:', e);
    // fallback to memory
    memoryState.smsIngestionLogs = memoryState.smsIngestionLogs || [];
    memoryState.smsIngestionLogs.push(newLog);
  }
  
  // Trigger Asynchronous ntfy.sh Alert
  const ntfyUrl = process.env.NTFY_TOPIC_URL;
  if (ntfyUrl) {
    fetch(ntfyUrl, {
      method: 'POST',
      body: `📥 SMS received and stored locally (log ${logId}).`
    }).catch(err => console.error('NTFY push failed:', err));
  }

  res.status(200).json({ success: true, logId: newLog.id, status: 'RECEIVED' });
});
app.post('/api/ingest/sms', ingestSmsHandler);
app.post('/sms-endpoint', ingestSmsHandler);
// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Zod error handler middleware
app.use((err: any, req: any, res: any, next: any) => {
  if (err.name === 'ZodError') {
    res.status(400).json({ error: 'Validation failed', details: err.errors });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Internal Server Error' });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  startNotificationScheduler();

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://0.0.0.0:${PORT}`);
  });

  // Graceful shutdown
  process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    server.close(() => {
      console.log('HTTP server closed');
      process.exit(0);
    });
  });
}

startServer();
