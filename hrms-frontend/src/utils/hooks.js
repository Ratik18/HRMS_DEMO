import { useEffect, useState } from 'react';
import { employeeService } from '../services/employeeService';
import { employeeName, getPageData } from './format';

// Re-renders on an interval so clocks and "time worked" counters stay live.
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

// Attendance and leave records carry the "employeeId" claim of the login token. Today the auth-service sets it to the
// auth user id, which is NOT guaranteed to equal the employee-service id, so names are looked up only when you opt in
// with VITE_SHOW_EMPLOYEE_NAMES=true (use it once both ids are the same). Otherwise "Employee #id" is shown.
export const SHOW_EMPLOYEE_NAMES = import.meta.env.VITE_SHOW_EMPLOYEE_NAMES === 'true';

export function useEmployeeDirectory() {
  const [people, setPeople] = useState([]);
  useEffect(() => {
    if (!SHOW_EMPLOYEE_NAMES) return undefined;
    let alive = true;
    employeeService.list({ page: 0, size: 1000 })
      .then((response) => { if (alive) setPeople(getPageData(response).content); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  const names = new Map(people.map((person) => [person.id, employeeName(person)]));
  const nameOf = (id) => names.get(id) || `Employee #${id}`;
  const matches = (id, query) => {
    const q = String(query || '').trim().toLowerCase().replace('#', '');
    return !q || String(id).includes(q) || nameOf(id).toLowerCase().includes(q);
  };
  return { people, nameOf, matches };
}
