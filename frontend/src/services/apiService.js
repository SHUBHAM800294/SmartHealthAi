/**
 * API Service — Axios instance for FastAPI backend.
 * Production-only. All calls go to the real backend.
 * Errors propagate to the caller — pages handle their own error states.
 */

import axios from 'axios'
import { auth } from './firebase'

const api = axios.create({
  baseURL:  import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1',
  timeout:  20000,
  headers:  { 'Content-Type': 'application/json' },
})

// -------------------------------------------------------
// Request interceptor — attach Firebase JWT
// -------------------------------------------------------
api.interceptors.request.use(
  async (config) => {
    const user = auth.currentUser
    if (user) {
      try {
        const token = await user.getIdToken(/* forceRefresh= */ false)
        config.headers.Authorization = `Bearer ${token}`
      } catch {
        // Token expired or revoked — let the 401 handler below deal with it
      }
    }
    return config
  },
  (err) => Promise.reject(err),
)

// -------------------------------------------------------
// Response interceptor — unified error handling
// -------------------------------------------------------
api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const message =
      err.response?.data?.detail ||
      err.response?.data?.message ||
      err.message ||
      'An unexpected error occurred.'

    if (err.response?.status === 401) {
      // Token invalid / expired — force re-login
      auth.signOut().catch(() => {})
      window.location.href = '/login'
    }

    return Promise.reject(new Error(message))
  },
)

// -------------------------------------------------------
// Dashboard
// -------------------------------------------------------
export const dashboardAPI = {
  getSummary:    (centerId) =>
    api.get('/dashboard/summary', { params: centerId ? { center_id: centerId } : {} }),
  getStats:      (centerId) =>
    api.get('/dashboard/stats',   { params: centerId ? { center_id: centerId } : {} }),
  getAlerts:     (limit = 10) => api.get('/dashboard/alerts',     { params: { limit } }),
  getActivities: (limit = 20) => api.get('/dashboard/activities', { params: { limit } }),
}

// -------------------------------------------------------
// Patients
// -------------------------------------------------------
export const patientAPI = {
  getAll:     (params) => api.get('/patients',                    { params }),
  getById:    (id)     => api.get(`/patients/${id}`),
  create:     (data)   => api.post('/patients', data),
  update:     (id, d)  => api.put(`/patients/${id}`, d),
  delete:     (id)     => api.delete(`/patients/${id}`),
  getHistory: (id)     => api.get(`/patients/${id}/history`),
  addVisit:   (id, d)  => api.post(`/patients/${id}/visits`, d),
  search:     (q)      => api.get('/patients/search',             { params: { q } }),
}

// -------------------------------------------------------
// Medicines
// -------------------------------------------------------
export const medicineAPI = {
  getAll:          (params) => api.get('/medicines',                  { params }),
  getById:         (id)     => api.get(`/medicines/${id}`),
  create:          (data)   => api.post('/medicines', data),
  update:          (id, d)  => api.put(`/medicines/${id}`, d),
  delete:          (id)     => api.delete(`/medicines/${id}`),
  getLowStock:     ()       => api.get('/medicines/low-stock'),
  getExpiringSoon: (days=30)=> api.get('/medicines/expiring-soon',    { params: { days } }),
  getStockHistory: (id)     => api.get(`/medicines/${id}/stock-history`),
  updateStock:     (id, d)  => api.post(`/medicines/${id}/stock-update`, d),
  getCategories:   ()       => api.get('/medicines/categories'),
}

// -------------------------------------------------------
// Doctors
// -------------------------------------------------------
export const doctorAPI = {
  getAll:          (params) => api.get('/doctors',                    { params }),
  getById:         (id)     => api.get(`/doctors/${id}`),
  create:          (data)   => api.post('/doctors', data),
  update:          (id, d)  => api.put(`/doctors/${id}`, d),
  delete:          (id)     => api.delete(`/doctors/${id}`),
  markAttendance:  (id, d)  => api.post(`/doctors/${id}/attendance`, d),
  getAttendance:   (id, p)  => api.get(`/doctors/${id}/attendance`,   { params: p }),
  applyLeave:      (id, d)  => api.post(`/doctors/${id}/leave`, d),
  approveLeave:    (id, lid)=> api.put(`/doctors/${id}/leave/${lid}/approve`),
  getAvailability: (cid)    => api.get('/doctors/availability',        { params: { center_id: cid } }),
}

// -------------------------------------------------------
// Beds
// -------------------------------------------------------
export const bedAPI = {
  getAll:     (params) => api.get('/beds',                   { params }),
  getById:    (id)     => api.get(`/beds/${id}`),
  create:     (data)   => api.post('/beds', data),
  update:     (id, d)  => api.put(`/beds/${id}`, d),
  allocate:   (id, d)  => api.post(`/beds/${id}/allocate`, d),
  discharge:  (id)     => api.post(`/beds/${id}/discharge`),
  getSummary: (cid)    => api.get('/beds/summary',           { params: { center_id: cid } }),
}

// -------------------------------------------------------
// Laboratory
// -------------------------------------------------------
export const labAPI = {
  getTests:       (params) => api.get('/laboratory/tests',            { params }),
  getById:        (id)     => api.get(`/laboratory/tests/${id}`),
  createTest:     (data)   => api.post('/laboratory/tests', data),
  updateTest:     (id, d)  => api.put(`/laboratory/tests/${id}`, d),
  deleteTest:     (id)     => api.delete(`/laboratory/tests/${id}`),
  getSampleQueue: (cid)    => api.get('/laboratory/queue',            { params: { center_id: cid } }),
  addSample:      (data)   => api.post('/laboratory/samples', data),
  updateResult:   (id, d)  => api.put(`/laboratory/samples/${id}/result`, d),
}

// -------------------------------------------------------
// Health Centres
// -------------------------------------------------------
export const healthCenterAPI = {
  getAll:       (params) => api.get('/health-centers',               { params }),
  getById:      (id)     => api.get(`/health-centers/${id}`),
  create:       (data)   => api.post('/health-centers', data),
  update:       (id, d)  => api.put(`/health-centers/${id}`, d),
  getMetrics:   (id)     => api.get(`/health-centers/${id}/metrics`),
  getResources: (id)     => api.get(`/health-centers/${id}/resources`),
}

// -------------------------------------------------------
// District
// -------------------------------------------------------
export const districtAPI = {
  getSummary:    ()  => api.get('/district/summary'),
  getCritical:   ()  => api.get('/district/critical-centers'),
  getHeatmap:    ()  => api.get('/district/heatmap'),
  getAlerts:     ()  => api.get('/district/alerts'),
}

// -------------------------------------------------------
// AI / Gemini
// -------------------------------------------------------
export const aiAPI = {
  chat:               (messages, language, context) =>
    api.post('/ai/chat', { messages, language, context }),

  getForecast:        (type, params) =>
    api.post('/ai/forecast', { type, ...params }),

  getRecommendations: (data) =>
    api.post('/ai/recommendations', data),

  generateReport:     (type, reportData) =>
    api.post('/ai/reports', { type, report_data: reportData }),

  getRiskScore:       (centerId) =>
    api.get(`/ai/risk-score/${centerId}`),

  getInsights:        (centerId) =>
    api.get('/ai/insights', { params: centerId ? { center_id: centerId } : {} }),

  translateText:      (text, targetLang) =>
    api.post('/ai/translate', { text, target_language: targetLang }),
}

// -------------------------------------------------------
// Reports
// -------------------------------------------------------
export const reportAPI = {
  generate:   (type, params) => api.post('/reports/generate',   { type, ...params }),
  getAll:     (params)       => api.get('/reports',              { params }),
  getById:    (id)           => api.get(`/reports/${id}`),
  download:   (id)           => api.get(`/reports/${id}/download`, { responseType: 'blob' }),
  delete:     (id)           => api.delete(`/reports/${id}`),
}

// -------------------------------------------------------
// Notifications
// -------------------------------------------------------
export const notificationAPI = {
  getAll:      (params) => api.get('/notifications',       { params }),
  markRead:    (id)     => api.put(`/notifications/${id}/read`),
  markAllRead: ()       => api.put('/notifications/read-all'),
  saveFCMToken:(token)  => api.post('/notifications/fcm-token', { token }),
}

export default api
