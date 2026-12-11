import api from './api';

// Gateway -> hrms-attendance-service (/api/attendance/**).
// The employee is taken from the JWT on the server; the client never sends an employee id for "my" calls.
// Date params are ISO dates (YYYY-MM-DD); date-times are local ISO without timezone (YYYY-MM-DDTHH:mm:ss).
export const attendanceService = {
  checkIn: (checkInTime) => api.post('/api/attendance/check-in', { checkInTime }),
  checkOut: (checkOutTime) => api.post('/api/attendance/check-out', { checkOutTime }),
  my: (startDate, endDate) => api.get('/api/attendance/my', { params: { startDate, endDate } }),
  mySummary: (startDate, endDate) => api.get('/api/attendance/reports/summary/me', { params: { startDate, endDate } }),
  myMonthly: (year, month) => api.get('/api/attendance/reports/monthly/me', { params: { year, month } }),
  // HR / Admin only
  all: (startDate, endDate) => api.get('/api/attendance', { params: { startDate, endDate } }),
  daily: (date) => api.get('/api/attendance/reports/daily', { params: { date } }),
  correct: (id, payload) => api.put(`/api/attendance/${id}/correction`, payload),
  summary: (employeeId, startDate, endDate) =>
    api.get(`/api/attendance/reports/summary/${employeeId}`, { params: { startDate, endDate } }),
  monthly: (employeeId, year, month) =>
    api.get(`/api/attendance/reports/monthly/${employeeId}`, { params: { year, month } }),
};

export const ATTENDANCE_STATUSES = ['PRESENT', 'ABSENT', 'HALF_DAY', 'ON_LEAVE', 'HOLIDAY', 'WEEK_OFF'];
