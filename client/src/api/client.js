import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: attach token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('kisan_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle 401s gracefully
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Don't auto-redirect on public check
      if (!error.config.url.includes('/auth/me')) {
        localStorage.removeItem('kisan_token');
        localStorage.removeItem('kisan_user');
      }
    }
    return Promise.reject(error);
  }
);

// API Service endpoints
export const authApi = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
};

export const listingsApi = {
  getListings: (params) => api.get('/listings', { params }),
  getListingById: (id) => api.get(`/listings/${id}`),
  createListing: (formData) =>
    api.post('/listings', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updateListing: (id, formData) =>
    api.put(`/listings/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  deleteListing: (id) => api.delete(`/listings/${id}`),
  getMyListings: () => api.get('/listings/farmer/mine'),
};

export const ordersApi = {
  createOrder: (data) => api.post('/orders', data),
  getMyOrders: (params) => api.get('/orders/mine', { params }),
  getOrderById: (id) => api.get(`/orders/${id}`),
  updateStatus: (id, data) => api.patch(`/orders/${id}/status`, data),
  getFarmerEarnings: () => api.get('/orders/farmer/earnings'),
};

export const adminApi = {
  getPendingFarmers: () => api.get('/admin/farmers/pending'),
  verifyFarmer: (id, data) => api.patch(`/admin/farmers/${id}/verify`, data),
  getFlaggedListings: () => api.get('/admin/flagged-listings'),
  unflagListing: (id) => api.patch(`/admin/listings/${id}/unflag`),
  getStats: () => api.get('/admin/stats'),
};

export const trendsApi = {
  getPriceTrends: (crop, district) =>
    api.get('/price-trends', { params: { crop, district } }),
  getDistrictTrends: (crop, district) =>
    api.get('/price-trends', { params: { crop, district } }),
  getFilterMeta: () => api.get('/crops-districts/meta'),
};

export default api;
