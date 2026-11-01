import { Record, Item, RecordFormData, ItemFormData, Attachment, SearchResult } from '../types';

const BASE = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');

export function getToken(): string {
  return localStorage.getItem('authToken') || '';
}

export function setToken(token: string): void {
  localStorage.setItem('authToken', token);
}

export function clearToken(): void {
  localStorage.removeItem('authToken');
}

// Convert stored asset URLs (which may be root-relative or absolute with a
// hardcoded host) into URLs that resolve correctly under the app base path
// (e.g. /anchor) on the current origin.
export function resolveAssetUrl(url: string): string {
  if (!url) return '';
  // Absolute URL pointing at our own uploads endpoint → use path relative to base.
  if (/^https?:\/\//i.test(url)) {
    const uploadsIdx = url.indexOf('/api/uploads/');
    if (uploadsIdx !== -1) {
      return `${BASE}${url.slice(uploadsIdx)}`;
    }
    return url; // external URL, leave untouched
  }
  // Root-relative URL → prefix with the app base path (e.g. /anchor).
  if (url.startsWith('/')) {
    if (url === BASE || url.startsWith(BASE + '/')) return url;
    return `${BASE}${url}`;
  }
  return url; // data: URL or plain relative
}

async function apiFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const headers = new Headers(options.headers || {});
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const res = await fetch(`${BASE}${url}`, { ...options, headers });
  if (res.status === 401 && !url.startsWith('/api/auth/')) {
    clearToken();
    window.dispatchEvent(new Event('auth-unauthorized'));
  }
  return res;
}

async function throwApiError(res: Response, fallback: string): Promise<never> {
  let detail = `${res.status}`;
  try {
    const body = await res.json();
    if (Array.isArray(body?.details) && body.details.length > 0) {
      detail = body.details
        .map((d: any) => [d.path?.join('.'), d.message].filter(Boolean).join(': '))
        .join('; ');
    } else if (body?.error) {
      detail = `${res.status}: ${body.error}`;
    }
  } catch {
    /* keep fallback */
  }
  throw new Error(`${fallback}: ${detail}`);
}

export async function fetchRecords(type?: string): Promise<Record[]> {
  const params = new URLSearchParams();
  if (type && type !== 'All') params.append('type', type);
  const res = await apiFetch(`/api/records?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch records');
  return res.json();
}

export async function fetchRecordById(id: string): Promise<Record> {
  const res = await apiFetch(`/api/records/${id}`);
  if (!res.ok) throw new Error('Record not found');
  return res.json();
}

export async function createRecord(data: RecordFormData): Promise<Record> {
  const res = await apiFetch('/api/records', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) return throwApiError(res, 'Failed to create record');
  return res.json();
}

export async function updateRecord(id: string, data: Partial<RecordFormData>): Promise<Record> {
  const res = await apiFetch(`/api/records/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) return throwApiError(res, 'Failed to update record');
  return res.json();
}

export async function deleteRecord(id: string): Promise<void> {
  const res = await apiFetch(`/api/records/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete record');
}

export async function fetchItems(recordId?: string, limit?: number): Promise<Item[]> {
  if (recordId) {
    const params = new URLSearchParams();
    if (limit) params.append('limit', limit.toString());
    const res = await apiFetch(`/api/records/${recordId}/items?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch items');
    return res.json();
  }
  return []; // Should not happen directly via this helper unless custom endpoint
}

export async function createItem(data: ItemFormData): Promise<Item> {
  const res = await apiFetch('/api/items', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) return throwApiError(res, 'Failed to create item');
  return res.json();
}

export async function updateItem(id: string, data: Partial<ItemFormData>): Promise<Item> {
  const res = await apiFetch(`/api/items/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) return throwApiError(res, 'Failed to update item');
  return res.json();
}

export async function deleteItem(id: string): Promise<void> {
  const res = await apiFetch(`/api/items/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete item');
}

export async function uploadFiles(files: File[], recordId?: string): Promise<Attachment[]> {
  const formData = new FormData();
  files.forEach(file => formData.append('files', file));
  if (recordId) formData.append('recordId', recordId);
  const res = await apiFetch('/api/upload', {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error('Failed to upload files');
  return res.json();
}

export async function fetchRecordAttachments(recordId: string): Promise<Attachment[]> {
  const res = await apiFetch(`/api/records/${recordId}/attachments`);
  if (!res.ok) throw new Error('Failed to fetch staged attachments');
  return res.json();
}

export async function removeRecordAttachment(recordId: string, attachmentId: string): Promise<void> {
  const res = await apiFetch(`/api/records/${recordId}/attachments/${attachmentId}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to remove attachment');
}

export async function searchGlobal(query: string): Promise<SearchResult[]> {
  if (!query.trim()) return [];
  const res = await apiFetch(`/api/search?q=${encodeURIComponent(query.trim())}`);
  if (!res.ok) throw new Error('Search failed');
  return res.json();
}

export async function fetchReminders(): Promise<Array<{ item: Item; record: Record }>> {
  const res = await apiFetch('/api/reminders');
  if (!res.ok) throw new Error('Failed to fetch reminders');
  return res.json();
}

export async function login(email: string, password: string): Promise<{ token: string; user: { email: string } }> {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) return throwApiError(res, 'Login failed');
  return res.json();
}

export async function register(email: string, password: string): Promise<{ token: string; user: { email: string } }> {
  const res = await fetch(`${BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) return throwApiError(res, 'Registration failed');
  return res.json();
}

export async function logout(): Promise<void> {
  try {
    const res = await apiFetch('/api/auth/logout', { method: 'POST' });
    if (!res.ok) throw new Error('Failed to logout');
  } finally {
    clearToken();
  }
}

export async function fetchCurrentUser(): Promise<{ email: string }> {
  const res = await apiFetch('/api/auth/me');
  if (!res.ok) throw new Error('Session invalid');
  const body = await res.json();
  return body.user;
}
