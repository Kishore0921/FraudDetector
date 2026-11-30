import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export const authAPI = {
  login: (username, password) => api.post('/auth/login', { username, password }),
  register: (userData) => api.post('/auth/register', userData),
  getMe: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
};

export const transactionsAPI = {
  predict: (txnData) => api.post('/transactions/predict', txnData),
  list: (params) => api.get('/transactions/', { params }),
  getDetails: (id) => api.get(`/transactions/${id}`),
};

export const analyticsAPI = {
  getSummary: () => api.get('/analytics/summary'),
  getByType: () => api.get('/analytics/by-type'),
  getRiskDistribution: () => api.get('/analytics/risk-distribution'),
  getTrends: () => api.get('/analytics/trends'),
  getMonitoring: () => api.get('/analytics/monitoring'),
};

export const mlAPI = {
  getComparison: () => api.get('/ml/comparison'),
  getMetadata: () => api.get('/ml/metadata'),
  getFeatures: () => api.get('/ml/features'),
  getVersions: () => api.get('/ml/versions'),
  comparePredict: (txnData) => api.post('/ml/compare-predict', txnData),
  retrain: (data) => api.post('/ml/retrain', data || {}),
};

export const adminAPI = {
  getUsers: () => api.get('/admin/users'),
  getAlerts: (params) => api.get('/admin/alerts', { params }),
  updateAlertStatus: (alertId, status, notes) =>
    api.patch(`/admin/alerts/${alertId}`, { status, notes }),
  getSystemStats: () => api.get('/admin/system-stats'),
};

export const simulationAPI = {
  getSampleInputs: () => api.get('/simulation/sample-inputs'),
  runSimulation: (num_transactions = 10, include_fraud = true) =>
    api.post('/simulation/run', { num_transactions, include_fraud }),
};

export default api;
