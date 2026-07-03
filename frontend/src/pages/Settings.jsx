import React, { useState } from 'react'
import { useTranslation }   from 'react-i18next'
import { useTheme }         from '../context/ThemeContext'
import { useAuth }          from '../context/AuthContext'
import { Sun, Moon, Globe, Bell, Shield, User } from 'lucide-react'
import toast from 'react-hot-toast'

const LANGUAGES = [
  { code: 'en', label: 'English'   },
  { code: 'hi', label: 'हिंदी'    },
  { code: 'gu', label: 'ગુજરાતી'  },
  { code: 'ta', label: 'தமிழ்'    },
  { code: 'mr', label: 'मराठी'    },
]

export default function Settings() {
  const { isDark, toggleTheme }  = useTheme()
  const { i18n }                 = useTranslation()
  const { profile }              = useAuth()
  const [notifications, setNotifications] = useState(true)

  return (
    <div className="max-w-2xl space-y-6">
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Manage your preferences and account</p>
      </div>

      {/* Profile */}
      <div className="card p-5">
        <div className="flex items-center gap-3 mb-4">
          <User className="w-5 h-5 text-neutral-500" />
          <h2 className="section-title">Profile</h2>
        </div>
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-primary-100 dark:bg-primary-900/30 rounded-2xl flex items-center justify-center">
            <span className="text-xl font-bold text-primary-700 dark:text-primary-400">
              {profile?.displayName?.[0] || 'U'}
            </span>
          </div>
          <div>
            <p className="font-semibold text-neutral-900 dark:text-white">{profile?.displayName}</p>
            <p className="text-sm text-neutral-500">{profile?.email}</p>
            <span className="badge-primary capitalize text-xs mt-1">
              {profile?.role?.replace('_', ' ')}
            </span>
          </div>
        </div>
      </div>

      {/* Appearance */}
      <div className="card p-5">
        <div className="flex items-center gap-3 mb-4">
          <Sun className="w-5 h-5 text-neutral-500" />
          <h2 className="section-title">Appearance</h2>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-neutral-900 dark:text-white">Dark Mode</p>
            <p className="text-xs text-neutral-500 mt-0.5">Switch between light and dark theme</p>
          </div>
          <button
            onClick={toggleTheme}
            className={`relative w-12 h-6 rounded-full transition-colors ${isDark ? 'bg-primary-600' : 'bg-neutral-200'}`}
          >
            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform shadow-sm ${isDark ? 'translate-x-7' : 'translate-x-1'}`} />
          </button>
        </div>
      </div>

      {/* Language */}
      <div className="card p-5">
        <div className="flex items-center gap-3 mb-4">
          <Globe className="w-5 h-5 text-neutral-500" />
          <h2 className="section-title">Language</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              onClick={() => { i18n.changeLanguage(lang.code); toast.success(`Language set to ${lang.label}`) }}
              className={`px-4 py-2.5 rounded-xl text-sm font-medium border-2 transition-colors ${
                i18n.language === lang.code
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400'
                  : 'border-neutral-200 dark:border-dark-border text-neutral-700 dark:text-neutral-300 hover:border-primary-300'
              }`}
            >
              {lang.label}
            </button>
          ))}
        </div>
      </div>

      {/* Notifications */}
      <div className="card p-5">
        <div className="flex items-center gap-3 mb-4">
          <Bell className="w-5 h-5 text-neutral-500" />
          <h2 className="section-title">Notifications</h2>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-neutral-900 dark:text-white">Push Notifications</p>
            <p className="text-xs text-neutral-500">Receive alerts for critical events</p>
          </div>
          <button
            onClick={() => setNotifications((v) => !v)}
            className={`relative w-12 h-6 rounded-full transition-colors ${notifications ? 'bg-primary-600' : 'bg-neutral-200'}`}
          >
            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform shadow-sm ${notifications ? 'translate-x-7' : 'translate-x-1'}`} />
          </button>
        </div>
      </div>
    </div>
  )
}
