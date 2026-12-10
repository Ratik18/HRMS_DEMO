import { labelize } from '../utils/format';

// Works for attendance statuses (PRESENT, HALF_DAY...) and leave statuses (PENDING, APPROVED...).
export default function StatusBadge({ value }) {
  const key = String(value || 'unknown').toLowerCase();
  return <span className={`status-badge status-${key}`}>{labelize(value)}</span>;
}
