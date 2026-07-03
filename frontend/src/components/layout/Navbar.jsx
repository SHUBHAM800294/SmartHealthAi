/**
 * Top Navigation Bar
 * Search, Notifications, Language Switcher, Theme Toggle, User Menu
 */

import React, { useState, useRef, useEffect } from 'react'
import { useNavigate }    from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { useAuth }        from '../../context/AuthContext'
import { useTheme }       from '../../context/ThemeContext'
import { useAlerts }      from '../../context/AlertContext'
import { formatDistanceToNow } from 'date-fns'
import clsx from 'clsx'
import {
  Menu, Search, Bell, Sun, Moon, Globe, ChevronDown,
  AlertTriangle, AlertCircle, Info, CheckCircle, User, LogOut, Settings,
} from 'lucide-react'

// Language options
const LANGUAGES = [
  { code: 'en', label: 'English',   flag: '🇬🇧' },
  { code: 'hi', label: 'हिंदी',     flag: '🇮🇳' },
  { code: 'gu', label: 'ગુજરાતી',   flag: '🇮🇳' },
  { code: 'ta', label: 'தமிழ்',     flag: '🇮🇳' },
  { code: 'mr', label: 'मराठी',     flag: '🇮🇳' },
]

const SEVERITY_ICONS = {
  critical: <AlertTriangle className="w-4 h-4 text-danger-500" />,
  warning:  <AlertCircle   className="w-4 h-4 text-warning-500" />,
  info:     <Info           className="w-4 h-4 text-primary-500" />,
  success:  <CheckCircle    className="w-4 h-4 text-success-500" />,
}

export default function Navbar({ onMobileMenuToggle }) {
  const { t, i18n }        = useTranslation()
  const { profile, logout } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const { alerts, unreadCount, markAsRead } = useAlerts()
  const navigate           = useNavigate()

  const [showNotifications, setShowNotifications] = useState(false)
  const [showLanguages,     setShowLanguages]     = useState(false)
  const [showUserMenu,      setShowUserMenu]      = useState(false)
  const [searchQuery,       setSearchQuery]       = useState('')

  const notifRef = useRef(null)
  const langRef  = useRef(null)
  const userRef  = useRef(null)

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifications(false)
      if (langRef.current  && !langRef.current.contains(e.target))  setShowLanguages(false)
      if (userRef.current  && !userRef.current.contains(e.target))  setShowUserMenu(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const currentLang = LANGUAGES.find((l) => l.code === i18n.language) || LANGUAGES[0]

  return (
    <header className="flex items-center gap-3 px-4 md:px-6 py-3
                        bg-white dark:bg-dark-surface border-b border-neutral-100 dark:border-dark-border
                        sticky top-0 z-30 shadow-sm">

      {/* Mobile Menu Toggle */}
      <button
        onClick={onMobileMenuToggle}
        className="lg:hidden p-2 rounded-xl text-neutral-500 hover:bg-neutral-100 dark:hover:bg-dark-border transition-colors"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Search Bar */}
      <div className="flex-1 max-w-md">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`${t('common.search')} patients, medicines, doctors...`}
            className="w-full pl-9 pr-4 py-2 text-sm bg-neutral-50 dark:bg-dark-bg
                       border border-neutral-200 dark:border-dark-border rounded-xl
                       text-neutral-900 dark:text-white placeholder-neutral-400
                       focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent
                       transition-all duration-200"
          />
        </div>
      </div>

      <div className="flex items-center gap-1 md:gap-2 ml-auto">


        {/* Language Switcher */}
        <div className="relative" ref={langRef}>
          <button
            onClick={() => setShowLanguages((v) => !v)}
            className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-sm
                       text-neutral-600 dark:text-neutral-400
                       hover:bg-neutral-100 dark:hover:bg-dark-border transition-colors"
          >
            <Globe className="w-4 h-4" />
            <span className="hidden md:inline text-xs font-medium">{currentLang.flag} {currentLang.code.toUpperCase()}</span>
            <ChevronDown className="w-3 h-3 hidden md:block" />
          </button>

          <AnimatePresence>
            {showLanguages && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="absolute right-0 top-full mt-2 w-40 bg-white dark:bg-dark-surface
                           rounded-xl shadow-card-lg border border-neutral-100 dark:border-dark-border py-1 z-50"
              >
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => {
                      i18n.changeLanguage(lang.code)
                      localStorage.setItem('shcc-language', lang.code)
                      setShowLanguages(false)
                    }}
                    className={clsx(
                      'w-full flex items-center gap-2.5 px-3 py-2 text-sm transition-colors',
                      i18n.language === lang.code
                        ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400'
                        : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-dark-border'
                    )}
                  >
                    <span>{lang.flag}</span>
                    <span>{lang.label}</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl text-neutral-500 dark:text-neutral-400
                     hover:bg-neutral-100 dark:hover:bg-dark-border transition-colors"
        >
          {isDark
            ? <Sun  className="w-4 h-4 text-warning-400" />
            : <Moon className="w-4 h-4" />
          }
        </button>

        {/* Notifications Bell */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setShowNotifications((v) => !v)}
            className="relative p-2 rounded-xl text-neutral-500 dark:text-neutral-400
                       hover:bg-neutral-100 dark:hover:bg-dark-border transition-colors"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 bg-danger-500 text-white text-[10px]
                               font-bold rounded-full flex items-center justify-center px-0.5">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {showNotifications && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="absolute right-0 top-full mt-2 w-80 bg-white dark:bg-dark-surface
                           rounded-xl shadow-card-lg border border-neutral-100 dark:border-dark-border z-50"
              >
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-100 dark:border-dark-border">
                  <h3 className="font-semibold text-sm text-neutral-900 dark:text-white">
                    Alerts
                    {unreadCount > 0 && (
                      <span className="ml-2 badge-danger text-xs">{unreadCount}</span>
                    )}
                  </h3>
                </div>

                {/* Alert List */}
                <div className="max-h-80 overflow-y-auto">
                  {alerts.length === 0 ? (
                    <p className="text-center text-sm text-neutral-500 py-6">{t('alerts.noAlerts')}</p>
                  ) : (
                    alerts.slice(0, 10).map((alert) => (
                      <button
                        key={alert.id}
                        onClick={() => markAsRead(alert.id)}
                        className={clsx(
                          'w-full flex items-start gap-3 px-4 py-3 text-left transition-colors',
                          'hover:bg-neutral-50 dark:hover:bg-dark-border border-b border-neutral-50 dark:border-dark-border/50',
                          !alert.isRead && 'bg-primary-50/50 dark:bg-primary-900/10'
                        )}
                      >
                        <div className="mt-0.5 flex-shrink-0">
                          {SEVERITY_ICONS[alert.severity] || SEVERITY_ICONS.info}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-neutral-800 dark:text-white truncate">
                            {alert.title}
                          </p>
                          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 line-clamp-2">
                            {alert.message}
                          </p>
                          <p className="text-xs text-neutral-400 mt-1">
                            {alert.createdAt?.toDate
                              ? formatDistanceToNow(alert.createdAt.toDate(), { addSuffix: true })
                              : 'Just now'}
                          </p>
                        </div>
                        {!alert.isRead && (
                          <div className="w-2 h-2 bg-primary-500 rounded-full flex-shrink-0 mt-1.5" />
                        )}
                      </button>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* User Menu */}
        <div className="relative" ref={userRef}>
          <button
            onClick={() => setShowUserMenu((v) => !v)}
            className="flex items-center gap-2 px-2 py-1.5 rounded-xl
                       hover:bg-neutral-100 dark:hover:bg-dark-border transition-colors"
          >
            <div className="w-7 h-7 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center">
              <span className="text-xs font-semibold text-primary-700 dark:text-primary-400">
                {profile?.displayName?.[0]?.toUpperCase() || 'U'}
              </span>
            </div>
            <div className="hidden md:block text-left">
              <p className="text-xs font-semibold text-neutral-800 dark:text-white leading-none">
                {profile?.displayName || 'User'}
              </p>
              <p className="text-[10px] text-neutral-500 dark:text-neutral-400 capitalize mt-0.5">
                {profile?.role?.replace('_', ' ') || 'User'}
              </p>
            </div>
            <ChevronDown className="w-3 h-3 hidden md:block text-neutral-400" />
          </button>

          <AnimatePresence>
            {showUserMenu && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-dark-surface
                           rounded-xl shadow-card-lg border border-neutral-100 dark:border-dark-border py-1 z-50"
              >
                <button
                  onClick={() => { navigate('/settings'); setShowUserMenu(false) }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-sm
                             text-neutral-700 dark:text-neutral-300
                             hover:bg-neutral-50 dark:hover:bg-dark-border transition-colors"
                >
                  <Settings className="w-4 h-4" />
                  Settings
                </button>
                <div className="border-t border-neutral-100 dark:border-dark-border my-1" />
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-sm
                             text-danger-600 dark:text-danger-400
                             hover:bg-danger-50 dark:hover:bg-danger-900/20 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  )
}
