import axios from 'axios';

export const submitFDR = (formData) =>
  axios.post('/api/fdr/submit', formData, { headers: { 'Content-Type': 'multipart/form-data' } });

export const getMyFDRs = () => axios.get('/api/fdr/my');
export const getFDRById = (id) => axios.get(`/api/fdr/${id}`);
export const getNotifications = () => axios.get('/api/fdr/notifications');
export const markNotificationsRead = () => axios.patch('/api/fdr/notifications/read');

export const getAdminDashboard = () => axios.get('/api/admin/dashboard');
export const getAllFDRs = (params) => axios.get('/api/admin/fdrs', { params });
export const updateFDRStatus = (id, data) => axios.patch(`/api/admin/fdrs/${id}/status`, data);
export const flagFDR = (id, data) => axios.patch(`/api/admin/fdrs/${id}/flag`, data);
export const unflagFDR = (id) => axios.patch(`/api/admin/fdrs/${id}/unflag`);
export const getAdminReports = () => axios.get('/api/admin/reports');
