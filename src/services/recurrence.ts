import { RRule } from './rrule.ts';
import { Item, Record, LabelledValue } from '../types.ts';

// Parse a stored date string into a UTC midnight Date. reminderDate is either
// 'YYYY-MM-DD' (date picker) or a full ISO timestamp; recurrence math is done
// in UTC so results are independent of the server's local timezone.
export function toUtcDate(value: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (m) return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  const d = new Date(value);
  if (isNaN(d.getTime())) return new Date(NaN);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export function toDateKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// All occurrences of an RRULE within [start, nextDayOfEnd), anchored on the
// item's reminder date. Returns [] when there is no recurrence.
export function getRecurrenceOccurrences(rrule: string | undefined | null, reminderDate: string, start: Date, end: Date): Date[] {
  if (!rrule) return [];
  try {
    const rule = new RRule({ ...RRule.parseString(rrule), dtstart: toUtcDate(reminderDate) });
    return rule.between(start, end, true);
  } catch {
    return [];
  }
}

// True when the given date key is a recurrence occurrence within [start, nextDayOfEnd).
export function isRecurrenceOccurrence(rrule: string | undefined | null, reminderDate: string, dateKey: string, start: Date, end: Date): boolean {
  return getRecurrenceOccurrences(rrule, reminderDate, start, end).some(d => toDateKey(d) === dateKey);
}

// --- ICS (iCalendar) generation for reminders ---

function icsEscape(text: string): string {
  return (text || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

// Fold content lines at 75 octets per RFC 5545.
function foldLines(ics: string): string {
  return ics
    .split('\n')
    .flatMap(line => {
      const chunks: string[] = [];
      let cur = line;
      while (cur.length > 75) {
        chunks.push(cur.slice(0, 75));
        cur = ' ' + cur.slice(75); // continuation line starts with a space
      }
      chunks.push(cur);
      return chunks;
    })
    .join('\r\n');
}

function icsDateTime(value: string): string {
  // Whole-day (no time part) → DATE value type.
  if (/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    return `DTSTART;VALUE=DATE:${value.trim().replace(/-/g, '')}`;
  }
  // Otherwise emit as UTC datetime.
  const d = new Date(value);
  if (isNaN(d.getTime())) return `DTSTART;VALUE=DATE:${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`;
  return `DTSTART:${d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`;
}

function icsLine(field: string, value: string | undefined): string {
  return value ? `${field}:${value}` : '';
}

export function buildRemindersIcs(entries: Array<{ item: Item; record?: Record | null; at?: string }>): string {
  const nowIso = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const events = entries.map(({ item, record, at }) => {
    const amountLv: LabelledValue | undefined = (item.labelledValues || []).find(lv => lv.label === 'Amount');
    const amount = amountLv && lvNonEmpty(amountLv) ? `  •  ${amountLv.value}` : '';
    const description = [`Record: ${record?.name || ''}`, amount].filter(Boolean).join('\n');
    const lines = [
      'BEGIN:VEVENT',
      `UID:anchor-reminder-${item.id}@anchorv2`,
      `DTSTAMP:${nowIso}`,
      icsDateTime(item.reminderDate || ''),
      icsLine('SUMMARY', icsEscape(item.title)),
      icsLine('DESCRIPTION', icsEscape(description)),
      icsLine('CATEGORIES', icsEscape((item.tags || []).join(','))),
    ];
    if (item.rrule) lines.push(`RRULE:${item.rrule}`);
    lines.push('END:VEVENT');
    return lines;
  }).flat();

  return foldLines([
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Anchorv2//Reminders//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...events,
    'END:VCALENDAR',
    '',
  ].join('\n'));
}

function lvNonEmpty(lv: LabelledValue): boolean {
  return typeof lv.value === 'string' && lv.value.trim() !== '';
}