import api from './api';

// All calls go through the API Gateway -> hrms-attendance-service (/api/attendance/**).
// Date params are ISO dates (YYYY-MM-DD); date-times are local ISO without timezone (YYYY-MM-DDTHH:mm:ss).
export const attendanceService = {
  checkIn: (checkInTime) => api.post('/api/attendance/check-in', { checkInTime }),
  checkOut: (checkOutTime) => api.post('/api/attendance/check-out', { checkOutTime }),
  my: (startDate, endDate) => api.get('/api/attendance/my', { params: { startDate, endDate } }),
  // HR / Admin
  all: (startDate, endDate) => api.get('/api/attendance', { params: { startDate, endDate } }),
  correct: (id, payload) => api.put(`/api/attendance/${id}/correction`, payload),
  summary: (employeeId, startDate, endDate) =>
    api.get(`/api/attendance/reports/summary/${employeeId}`, { params: { startDate, endDate } }),
};

export const ATTENDANCE_STATUSES = ['PRESENT', 'ABSENT', 'HALF_DAY', 'ON_LEAVE', 'HOLIDAY', 'WEEK_OFF'];
