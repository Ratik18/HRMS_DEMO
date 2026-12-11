export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

export function formatCurrency(value) {
  if (value === null || value === undefined || value === '') return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(Number(value));
}

export function initials(value = '') {
  return String(value).trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'HR';
}

export function employeeName(employee = {}) {
  return [employee.firstName, employee.lastName].filter(Boolean).join(' ') || 'Unnamed employee';
}

export function getPageData(response) {
  const data = response?.data;
  if (Array.isArray(data)) return { content: data, totalElements: data.length, totalPages: 1, number: 0, size: data.length };
  return {
    content: Array.isArray(data?.content) ? data.content : [],
    totalElements: Number(data?.totalElements ?? data?.content?.length ?? 0),
    totalPages: Number(data?.totalPages ?? 1),
    number: Number(data?.number ?? 0),
    size: Number(data?.size ?? 10),
  };
}

/* ---------- Attendance & leave helpers ---------- */
const pad = (n) => String(n).padStart(2, '0');

export function toDateInput(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Local date-time without timezone, the format the Java LocalDateTime APIs expect.
export function toLocalDateTime(date = new Date()) {
  return `${toDateInput(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function monthBounds(year, month) {
  return { start: toDateInput(new Date(year, month, 1)), end: toDateInput(new Date(year, month + 1, 0)) };
}

export function parseDateTime(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatTime(value) {
  const date = parseDateTime(value);
  return date ? date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) : '—';
}

export function formatDateTime(value) {
  const date = parseDateTime(value);
  return date
    ? date.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })
    : '—';
}

// Value for <input type="datetime-local">
export function toDateTimeInput(value) {
  const date = parseDateTime(value);
  return date ? `${toDateInput(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}` : '';
}

export function weekday(value) {
  if (!value) return '';
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-IN', { weekday: 'short' });
}

export function workedMinutes(checkIn, checkOut) {
  const start = parseDateTime(checkIn);
  const end = parseDateTime(checkOut);
  if (!start || !end || end < start) return 0;
  return Math.round((end - start) / 60000);
}

export function formatDuration(minutes) {
  if (!minutes) return '—';
  return `${Math.floor(minutes / 60)}h ${pad(minutes % 60)}m`;
}

export function inclusiveDays(start, end) {
  if (!start || !end) return 0;
  const a = new Date(`${start}T00:00:00`);
  const b = new Date(`${end}T00:00:00`);
  const diff = Math.round((b - a) / 86400000) + 1;
  return Number.isNaN(diff) || diff < 1 ? 0 : diff;
}

export function formatDays(value) {
  const number = Number(value);
  return Number.isNaN(number) ? '—' : String(Number(number.toFixed(2)));
}

export function labelize(value) {
  return String(value || '—').toLowerCase().replace(/_/g, ' ');
}

// Working minutes for an attendance record: prefer the value computed by the attendance-service.
export function recordMinutes(record) {
  if (!record) return 0;
  if (record.workingMinutes !== undefined && record.workingMinutes !== null) return Number(record.workingMinutes) || 0;
  return workedMinutes(record.checkIn, record.checkOut);
}
