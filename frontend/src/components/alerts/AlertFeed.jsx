/**
 * Alert Feed — Real-time smart alerts panel
 */

import React from 'react'
import { motion } from 'framer-motion'
import { useAlerts } from '../../context/AlertContext'
import { AlertTriangle, AlertCircle, Info, CheckCircle, Bell } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import clsx from 'clsx'

const SEVERITY_CONFIG = {
  critical: {
    Icon:  AlertTriangle,
    bg:    'bg-danger-50 dark:bg-danger-900/20',
    border:'border-danger-200 dark:border-danger-800',
    icon:  'text-danger-600 dark:text-danger-400',
    badge: 'badge-danger',
  },
  warning: {
    Icon:  AlertCircle,
    bg:    'bg-warning-50 dark:bg-warning-900/20',
    border:'border-warning-200 dark:border-warning-800',
    icon:  'text-warning-600 dark:text-warning-400',
    badge: 'badge-warning',
  },
  info: {
    Icon:  Info,
    bg:    'bg-primary-50 dark:bg-primary-900/20',
    border:'border-primary-200 dark:border-primary-800',
    icon:  'text-primary-600 dark:text-primary-400',
    badge: 'badge-primary',
  },
  success: {
    Icon:  CheckCircle,
    bg:    'bg-success-50 dark:bg-success-900/20',
    border:'border-success-200 dark:border-success-800',
    icon:  'text-success-600 dark:text-success-400',
    badge: 'badge-success',
  },
}

export default function AlertFeed({ maxItems = 5 }) {
  const { alerts, markAsRead } = useAlerts()

  // Use real alerts
  const displayAlerts = alerts.slice(0, maxItems)

  return (
    <div className="card">
      <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-100 dark:border-dark-border">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-neutral-500" />
          <h2 className="section-title">Active Alerts</h2>
        </div>
        <span className="badge-danger text-xs">{displayAlerts.filter((a) => !a.isRead).length} new</span>
      </div>

      <div className="p-3 space-y-2">
        {displayAlerts.length === 0 ? (
          <div className="text-center py-6">
            <CheckCircle className="w-8 h-8 text-success-400 mx-auto mb-2" />
            <p className="text-sm text-neutral-500">No active alerts</p>
          </div>
        ) : (
          displayAlerts.map((alert, i) => {
            const cfg = SEVERITY_CONFIG[alert.severity] || SEVERITY_CONFIG.info
            const { Icon } = cfg

            return (
              <motion.div
                key={alert.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => markAsRead(alert.id)}
                className={clsx(
                  'flex items-start gap-2.5 p-3 rounded-xl border transition-all cursor-pointer',
                  cfg.bg, cfg.border,
                  !alert.isRead && 'shadow-sm'
                )}
              >
                <Icon className={clsx('w-4 h-4 flex-shrink-0 mt-0.5', cfg.icon)} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="text-xs font-semibold text-neutral-800 dark:text-white truncate">
                      {alert.title}
                    </p>
                    {!alert.isRead && (
                      <span className="w-1.5 h-1.5 bg-primary-500 rounded-full flex-shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2">
                    {alert.message}
                  </p>
                  {alert.createdAt?.toDate && (
                    <p className="text-[10px] text-neutral-400 mt-1">
                      {formatDistanceToNow(alert.createdAt.toDate(), { addSuffix: true })}
                    </p>
                  )}
                </div>
              </motion.div>
            )
          })
        )}
      </div>
    </div>
  )
}
