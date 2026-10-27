import axios from 'axios';

export const submitFDR = (formData) =>
  axios.post('/api/fdr/submit', formData, { headers: { 'Content-Type': 'multipart/form-data' } });

export const getMyFDRs = () => axios.get('/api/fdr/my');
export const getFDRById = (id) => axios.get(`/api/fdr/${id}`);
export const getNotifications = () => axios.get('/api/fdr/notifications');
export const markNotificationsRead = () => axios.patch('/api/fdr/notifications/read');
export const downloadDocument = (id) => axios.get(`/api/fdr/${id}/document`, { responseType: 'blob' });

export const getAdminDashboard = () => axios.get('/api/admin/dashboard');
export const getAllFDRs = (params) => axios.get('/api/admin/fdrs', { params });
export const updateFDRStatus = (id, data) => axios.patch(`/api/admin/fdrs/${id}/status`, data);
export const flagFDR = (id, data) => axios.patch(`/api/admin/fdrs/${id}/flag`, data);
export const unflagFDR = (id) => axios.patch(`/api/admin/fdrs/${id}/unflag`);
export const getAdminReports = () => axios.get('/api/admin/reports');

export const submitBankVerification = (fdrId, data) => axios.post(`/api/admin/fdrs/${fdrId}/verify`, data);
export const getBankVerification = (fdrId) => axios.get(`/api/admin/fdrs/${fdrId}/verification`);
export const verifyViaBankAPI = (fdrId) => axios.post(`/api/admin/fdrs/${fdrId}/verify-bank-api`);

export const submitReleaseRequest = (data) =>
  axios.post('/api/release/submit', data, { headers: { 'Content-Type': 'multipart/form-data' } });
export const getMyReleaseRequests = () => axios.get('/api/release/my');
export const getAllReleaseRequests = () => axios.get('/api/admin/release-requests');
export const reviewReleaseRequest = (id, data) => axios.patch(`/api/admin/release-requests/${id}`, data);

export const getAuditLogs = (params) => axios.get('/api/admin/audit-logs', { params });
export const triggerMaturityScan = () => axios.post('/api/admin/trigger-scan');

export const getObservations = (fdrId) => axios.get(`/api/admin/fdrs/${fdrId}/observations`);
export const addObservation = (fdrId, data) => axios.post(`/api/admin/fdrs/${fdrId}/observations`, data);
export const deleteObservation = (id) => axios.delete(`/api/admin/observations/${id}`);

export const getFDRRisk = (fdrId) => axios.get(`/api/admin/fdrs/${fdrId}/risk`);
export const getRiskQueue = () => axios.get('/api/admin/risk-queue');

export const getAlertConfigs = () => axios.get('/api/admin/alert-configs');
export const createAlertConfig = (data) => axios.post('/api/admin/alert-configs', data);
export const updateAlertConfig = (id, data) => axios.patch(`/api/admin/alert-configs/${id}`, data);
export const deleteAlertConfig = (id) => axios.delete(`/api/admin/alert-configs/${id}`);
