import api from './api';

// Gateway -> hrms-leave-service (/api/leaves/**) and leave types (/api/leave-types/**).
export const leaveService = {
  apply: (payload) => api.post('/api/leaves', payload),
  my: () => api.get('/api/leaves/my'),
  balance: () => api.get('/api/leaves/balance'),
  getById: (id) => api.get(`/api/leaves/${id}`),
  cancel: (id) => api.put(`/api/leaves/${id}/cancel`),
  // HR / Admin / Manager
  byStatus: (status) => api.get('/api/leaves', { params: { status } }),
  approve: (id, comment) => api.put(`/api/leaves/${id}/approve`, { comment }),
  reject: (id, comment) => api.put(`/api/leaves/${id}/reject`, { comment }),
};

export const leaveTypeService = {
  list: () => api.get('/api/leave-types'),
  create: (payload) => api.post('/api/leave-types/create', payload),
  update: (id, payload) => api.put(`/api/leave-types/${id}`, payload),
  remove: (id) => api.delete(`/api/leave-types/${id}`),
};

export const LEAVE_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'];
