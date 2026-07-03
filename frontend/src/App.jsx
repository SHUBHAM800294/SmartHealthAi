/**
 * App.jsx — Root Application Component
 * Configures providers, routing, and global notifications
 */

import React, { Suspense, lazy } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AnimatePresence } from 'framer-motion'

// Providers
import { AuthProvider }  from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { AlertProvider } from './context/AlertContext'

// Layouts
import MainLayout from './layouts/MainLayout'
import AuthLayout from './layouts/AuthLayout'

// Guards
import ProtectedRoute from './components/common/ProtectedRoute'
import RoleGuard      from './components/common/RoleGuard'

// Loading Fallback
import PageLoader from './components/common/PageLoader'

// Eagerly loaded auth pages (small, needed immediately)
import Login          from './pages/auth/Login'
import Register       from './pages/auth/Register'
import ForgotPassword from './pages/auth/ForgotPassword'

// Lazily loaded pages (code splitting per route)
const Dashboard       = lazy(() => import('./pages/dashboard/Dashboard'))
const Patients        = lazy(() => import('./pages/patients/Patients'))
const PatientDetails  = lazy(() => import('./pages/patients/PatientDetails'))
const PatientRegister = lazy(() => import('./pages/patients/PatientRegister'))
const Medicines       = lazy(() => import('./pages/medicines/Medicines'))
const MedicineDetails = lazy(() => import('./pages/medicines/MedicineDetails'))
const Doctors         = lazy(() => import('./pages/doctors/Doctors'))
const DoctorDetails   = lazy(() => import('./pages/doctors/DoctorDetails'))
const Beds            = lazy(() => import('./pages/beds/Beds'))
const Laboratory      = lazy(() => import('./pages/laboratory/Laboratory'))
const HealthCenters   = lazy(() => import('./pages/health-centers/HealthCenters'))
const HealthCenterDetails = lazy(() => import('./pages/health-centers/HealthCenterDetails'))
const DistrictCommand = lazy(() => import('./pages/district/DistrictCommand'))
const Reports         = lazy(() => import('./pages/reports/Reports'))
const Settings        = lazy(() => import('./pages/Settings'))
const NotFound        = lazy(() => import('./pages/NotFound'))

// ------------------------------------
// App Component
// ------------------------------------
export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AlertProvider>
          {/* Global Toast Notifications */}
          <Toaster
            position="top-right"
            gutter={12}
            toastOptions={{
              duration: 4000,
              style: {
                background: 'var(--toast-bg, #fff)',
                color:      'var(--toast-color, #171717)',
                borderRadius: '12px',
                boxShadow:  '0 4px 6px -1px rgba(0,0,0,0.1)',
                fontSize:   '14px',
              },
              success: { iconTheme: { primary: '#22c55e', secondary: '#fff' } },
              error:   { iconTheme: { primary: '#f43f5e', secondary: '#fff' } },
            }}
          />

          <Suspense fallback={<PageLoader />}>
            <AnimatePresence mode="wait">
              <Routes>
                {/* ---- Auth Routes ---- */}
                <Route element={<AuthLayout />}>
                  <Route path="/login"           element={<Login />} />
                  <Route path="/register"        element={<Register />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                </Route>

                {/* ---- Protected App Routes ---- */}
                <Route element={<ProtectedRoute />}>
                  <Route element={<MainLayout />}>
                    {/* Dashboard — all authenticated users */}
                    <Route index                    element={<Navigate to="/dashboard" replace />} />
                    <Route path="/dashboard"        element={<Dashboard />} />

                    {/* Patients */}
                    <Route element={<RoleGuard module="patients" />}>
                      <Route path="/patients"           element={<Patients />} />
                      <Route path="/patients/register"  element={<PatientRegister />} />
                      <Route path="/patients/:id"       element={<PatientDetails />} />
                    </Route>

                    {/* Medicines */}
                    <Route element={<RoleGuard module="medicines" />}>
                      <Route path="/medicines"      element={<Medicines />} />
                      <Route path="/medicines/:id"  element={<MedicineDetails />} />
                    </Route>

                    {/* Doctors */}
                    <Route element={<RoleGuard module="doctors" />}>
                      <Route path="/doctors"      element={<Doctors />} />
                      <Route path="/doctors/:id"  element={<DoctorDetails />} />
                    </Route>

                    {/* Beds */}
                    <Route element={<RoleGuard module="beds" />}>
                      <Route path="/beds" element={<Beds />} />
                    </Route>

                    {/* Laboratory */}
                    <Route element={<RoleGuard module="laboratory" />}>
                      <Route path="/laboratory" element={<Laboratory />} />
                    </Route>

                    {/* Health Centers */}
                    <Route element={<RoleGuard module="health_centers" />}>
                      <Route path="/health-centers"      element={<HealthCenters />} />
                      <Route path="/health-centers/:id"  element={<HealthCenterDetails />} />
                    </Route>

                    {/* District Command — Admin only */}
                    <Route element={<RoleGuard module="district" allowedRoles={['district_officer', 'cmho']} />}>
                      <Route path="/district" element={<DistrictCommand />} />
                    </Route>

                    {/* Reports */}
                    <Route element={<RoleGuard module="reports" />}>
                      <Route path="/reports" element={<Reports />} />
                    </Route>

                    {/* Settings */}
                    <Route path="/settings" element={<Settings />} />
                  </Route>
                </Route>

                {/* ---- 404 ---- */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </AnimatePresence>
          </Suspense>
        </AlertProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
