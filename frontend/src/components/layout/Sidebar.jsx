/**
 * Sidebar Navigation Component
 * Role-aware menu — shows only permitted modules per user role
 */

import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { useAuth }        from '../../context/AuthContext'
import { useAlerts }      from '../../context/AlertContext'
import clsx from 'clsx'
import {
  LayoutDashboard, Users, Pill, Stethoscope, BedDouble,
  FlaskConical, Building2, Map, FileBarChart2, Settings,
  LogOut, ChevronLeft, ChevronRight, AlertTriangle, Heart,
} from 'lucide-react'

// ------------------------------------
// Navigation Menu Items
// ------------------------------------
const NAV_ITEMS = [
  {
    id: 'dashboard',
    path: '/dashboard',
    icon: LayoutDashboard,
    labelKey: 'nav.dashboard',
    module: 'dashboard',
  },
  {
    id: 'patients',
    path: '/patients',
    icon: Users,
    labelKey: 'nav.patients',
    module: 'patients',
  },
  {
    id: 'medicines',
    path: '/medicines',
    icon: Pill,
    labelKey: 'nav.medicines',
    module: 'medicines',
  },
  {
    id: 'doctors',
    path: '/doctors',
    icon: Stethoscope,
    labelKey: 'nav.doctors',
    module: 'doctors',
  },
  {
    id: 'beds',
    path: '/beds',
    icon: BedDouble,
    labelKey: 'nav.beds',
    module: 'beds',
  },
  {
    id: 'laboratory',
    path: '/laboratory',
    icon: FlaskConical,
    labelKey: 'nav.laboratory',
    module: 'laboratory',
  },
  {
    id: 'health-centers',
    path: '/health-centers',
    icon: Building2,
    labelKey: 'nav.healthCenters',
    module: 'health_centers',
  },
  {
    id: 'district',
    path: '/district',
    icon: Map,
    labelKey: 'nav.district',
    module: 'district',
    allowedRoles: ['district_officer', 'cmho'],
    highlight: true,
  },
  {
    id: 'reports',
    path: '/reports',
    icon: FileBarChart2,
    labelKey: 'nav.reports',
    module: 'reports',
  },
]

// ------------------------------------
// Sidebar Component
// ------------------------------------
export default function Sidebar({ isOpen, onToggle, mobile = false }) {
  const { t }             = useTranslation()
  const { profile, logout, canAccess } = useAuth()
  const { unreadCount }   = useAlerts()
  const navigate          = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const sidebarWidth = isOpen ? 'w-64' : 'w-16'

  return (
    <motion.aside
      animate={{ width: isOpen ? 256 : 64 }}
      transition={{ duration: 0.25, ease: 'easeInOut' }}
      className={clsx(
        'relative flex flex-col h-full bg-white dark:bg-dark-surface',
        'border-r border-neutral-100 dark:border-dark-border',
        'shadow-card overflow-hidden flex-shrink-0',
        mobile && 'w-64'
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-neutral-100 dark:border-dark-border">
        <div className="w-8 h-8 bg-primary-600 rounded-xl flex items-center justify-center flex-shrink-0">
          <Heart className="w-4 h-4 text-white" />
        </div>
        <AnimatePresence>
          {(isOpen || mobile) && (
            <motion.div
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 'auto' }}
              exit={{ opacity: 0, width: 0 }}
              className="overflow-hidden whitespace-nowrap"
            >
              <p className="font-bold text-sm text-neutral-900 dark:text-white leading-none">Smart Health</p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Command Center</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Toggle button — desktop only */}
        {!mobile && (
          <button
            onClick={onToggle}
            className="ml-auto p-1 rounded-lg text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300
                       hover:bg-neutral-100 dark:hover:bg-dark-border transition-colors"
          >
            {isOpen
              ? <ChevronLeft className="w-4 h-4" />
              : <ChevronRight className="w-4 h-4" />
            }
          </button>
        )}
      </div>

      {/* Nav Items */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 no-scrollbar">
        <div className="space-y-1">
          {NAV_ITEMS.map((item) => {
            // Role-based visibility
            if (!canAccess(item.module)) return null
            if (item.allowedRoles && !item.allowedRoles.includes(profile?.role)) return null

            const Icon = item.icon
            const showAlert = item.id === 'dashboard' && unreadCount > 0

            return (
              <NavLink
                key={item.id}
                to={item.path}
                className={({ isActive }) =>
                  clsx(
                    'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 relative group',
                    isActive
                      ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400'
                      : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-dark-border hover:text-neutral-900 dark:hover:text-white',
                    item.highlight && !isActive && 'ring-1 ring-primary-200 dark:ring-primary-800'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <div className="relative flex-shrink-0">
                      <Icon className="w-5 h-5" />
                      {showAlert && (
                        <span className="absolute -top-1 -right-1 w-2 h-2 bg-danger-500 rounded-full" />
                      )}
                    </div>

                    <AnimatePresence>
                      {(isOpen || mobile) && (
                        <motion.span
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="whitespace-nowrap overflow-hidden"
                        >
                          {t(item.labelKey)}
                        </motion.span>
                      )}
                    </AnimatePresence>

                    {/* Tooltip for collapsed sidebar */}
                    {!isOpen && !mobile && (
                      <div className="absolute left-full ml-2 px-2 py-1 bg-neutral-900 text-white text-xs rounded-lg
                                      opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
                        {t(item.labelKey)}
                      </div>
                    )}
                  </>
                )}
              </NavLink>
            )
          })}
        </div>

        {/* Alerts Section */}
        {unreadCount > 0 && (
          <div className={clsx(
            'mt-4 mx-1 p-3 rounded-xl bg-danger-50 dark:bg-danger-900/20',
            'border border-danger-200 dark:border-danger-800',
            !isOpen && !mobile && 'flex justify-center'
          )}>
            <div className={clsx('flex items-center gap-2', !isOpen && !mobile && 'justify-center')}>
              <AlertTriangle className="w-4 h-4 text-danger-600 dark:text-danger-400 flex-shrink-0" />
              {(isOpen || mobile) && (
                <span className="text-xs font-medium text-danger-700 dark:text-danger-300">
                  {unreadCount} active alert{unreadCount !== 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>
        )}
      </nav>

      {/* Bottom — User Profile & Logout */}
      <div className="border-t border-neutral-100 dark:border-dark-border p-3 space-y-1">
        {/* Settings */}
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            clsx(
              'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
              isActive
                ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400'
                : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-dark-border'
            )
          }
        >
          <Settings className="w-5 h-5 flex-shrink-0" />
          {(isOpen || mobile) && <span>{t('nav.settings')}</span>}
        </NavLink>

        {/* User Info */}
        {(isOpen || mobile) && profile && (
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="w-8 h-8 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-sm font-semibold text-primary-700 dark:text-primary-400">
                {profile.displayName?.[0]?.toUpperCase() || 'U'}
              </span>
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-medium text-neutral-800 dark:text-white truncate">{profile.displayName}</p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 capitalize">
                {profile.role?.replace('_', ' ')}
              </p>
            </div>
          </div>
        )}

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium
                     text-neutral-600 dark:text-neutral-400
                     hover:bg-danger-50 dark:hover:bg-danger-900/20
                     hover:text-danger-600 dark:hover:text-danger-400
                     transition-all duration-200"
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          {(isOpen || mobile) && <span>{t('nav.logout')}</span>}
        </button>
      </div>
    </motion.aside>
  )
}
