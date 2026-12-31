import axios from 'axios';

export const sandbox =
  location.pathname === '/payment-test' || location.pathname.startsWith('/payment-test/');
const api = axios.create({
  baseURL: sandbox
    ? '/payment-test/api'
    : import.meta.env.VITE_API_URL
      ? `${import.meta.env.VITE_API_URL}/api`
      : '/api',
  withCredentials: true,
  headers: {
    'X-Kisan-Request': '1',
    'Content-Type': 'application/json',
  },
});

// Keep public search results only until the next stock or moderation change.
export const listingPages = new Map();
let inventoryVersion = 0;
export const getInventoryVersion = () => inventoryVersion;

api.interceptors.response.use(
  (response) => {
    const { method, url } = response.config;
    if (method !== 'get' && /^\/(listings|orders|admin|payments|auth\/profile)(\/|$)/.test(url)) {
      inventoryVersion++;
      listingPages.clear();
      trendCache.clear();
    }
    return response;
  },
  (error) => {
    if (error.response?.status === 401 && !error.config.url.startsWith('/auth/')) {
      window.dispatchEvent(new Event('session-expired'));
    }
    return Promise.reject(error);
  },
);

// API Service endpoints
export const authApi = {
  logout: () => api.post('/auth/logout'),
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
};

export const listingsApi = {
  getListings: (params, signal) => api.get('/listings', { params, signal }),
  getListingById: (id, signal) => api.get(`/listings/${id}`, { signal }),
  createListing: (formData) =>
    api.post('/listings', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updateListing: (id, formData) =>
    api.put(`/listings/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  deleteListing: (id) => api.delete(`/listings/${id}`),
  getMyListings: (signal) => api.get('/listings/farmer/mine', { signal }),
};

export const shoppingApi = {
  load: () => api.get('/shopping'),
  save: (changes) => api.put('/shopping', changes),
  quote: (ids, signal) => api.post('/shopping/quote', { ids }, { signal }),
};
export const ordersApi = {
  checkout: (data, key) =>
    api.post('/orders/checkout', data, { headers: { 'Idempotency-Key': key } }),
  cancel: (id) => api.post('/orders/' + id + '/cancel'),
  refund: (id, data) => api.post('/orders/' + id + '/refund', data),
  createOrder: (data, key) => api.post('/orders', data, { headers: { 'Idempotency-Key': key } }),
  getMyOrders: (params, signal) => api.get('/orders/mine', { params, signal }),
  getOrderById: (id) => api.get(`/orders/${id}`),
  review: (id, data) => api.post('/orders/' + id + '/review', data),
  updateStatus: (id, data) => api.patch(`/orders/${id}/status`, data),
  getFarmerEarnings: () => api.get('/orders/farmer/earnings'),
};

export const adminApi = {
  getPendingFarmers: () => api.get('/admin/farmers/pending'),
  verifyFarmer: (id, data) => api.patch(`/admin/farmers/${id}/verify`, data),
  getFlaggedListings: () => api.get('/admin/flagged-listings'),
  unflagListing: (id) => api.patch(`/admin/listings/${id}/unflag`),
  getStats: (signal) => api.get('/admin/stats', { signal }),
};

const trendCache = new Map();
function trend(crop, district, state) {
  const key = JSON.stringify([crop, district, state]);
  const cached = trendCache.get(key);
  if (cached && cached.until > Date.now()) return cached.response;
  const response = api.get('/price-trends', { params: { crop, district, state } }).catch((err) => {
    trendCache.delete(key);
    throw err;
  });
  if (trendCache.size >= 32) trendCache.delete(trendCache.keys().next().value);
  trendCache.set(key, { response, until: Date.now() + 60000 });
  return response;
}
// Only public district reports are shared across views. Never cache account or checkout data.
const reports = new Map();
async function report(path, signal, city) {
  const key = path + '|' + (city || '');
  const recent = reports.get(key);
  if (recent?.until > Date.now()) return { data: recent.data };
  const { data } = await api.get(path, { params: { city }, signal });
  if (reports.size >= 16) reports.delete(reports.keys().next().value);
  reports.set(key, { data, until: Date.now() + 60000 });
  return { data };
}
export const trendsApi = {
  centres: (signal) => report('/price-trends/centres', signal),
  board: (ids, signal, city) =>
    ids
      ? api.get('/price-trends/board', { params: { ids }, signal })
      : report('/price-trends/board', signal, city),
  getPriceTrends: trend,
  getDistrictTrends: (crop, district) => api.get('/price-trends', { params: { crop, district } }),
  getFilterMeta: () => api.get('/crops-districts/meta'),
};

export default api;

export const deskApi = {
  report: (params, signal) => api.get('/desk/report', { params, signal }),
  queue: (kind, params, signal) => api.get('/desk/queue/' + kind, { params, signal }),
  decide: (kind, id, action, reason) => api.patch('/desk/' + kind + '/' + id, { action, reason }),
  dispute: (id, reason) => api.post('/desk/orders/' + id + '/dispute', { reason }),
  edit: (id, fields) => api.put('/listings/' + id, fields),
  bulk: (rows) => api.post('/listings/bulk', { rows }),
};
