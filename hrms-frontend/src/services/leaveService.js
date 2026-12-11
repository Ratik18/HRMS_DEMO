import api from './api';

// Gateway -> hrms-leave-service.
// EMPLOYEE only: apply, my, balance, getById, cancel.   ADMIN/HR only: byStatus, approve, reject, setBalance.
export const leaveService = {
  apply: (payload) => api.post('/api/leaves', payload),
  my: () => api.get('/api/leaves/my'),
  balance: () => api.get('/api/leaves/balance'),
  getById: (id) => api.get(`/api/leaves/${id}`),
  cancel: (id) => api.put(`/api/leaves/${id}/cancel`),
  // HR / Admin
  byStatus: (status) => api.get('/api/leaves', { params: { status } }),
  approve: (id, comment) => api.put(`/api/leaves/${id}/approve`, { comment }),
  reject: (id, comment) => api.put(`/api/leaves/${id}/reject`, { comment }),
  setBalance: (payload) => api.put('/api/leaves/balance', payload), // { employeeId, leaveTypeId, year, balance }
};

// Everyone can read leave types; only HR/Admin can create them. (No update/delete API exists.)
export const leaveTypeService = {
  list: () => api.get('/api/leave-types'),
  getById: (id) => api.get(`/api/leave-types/${id}`),
  create: (payload) => api.post('/api/leave-types', payload),
};

export const LEAVE_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'];
