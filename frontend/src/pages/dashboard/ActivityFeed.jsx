/**
 * Activity Feed — renders real activities from backend.
 */

import React from 'react'
import { motion }     from 'framer-motion'
import { Users, Pill, Stethoscope, BedDouble, AlertTriangle, FlaskConical, Clock } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import clsx from 'clsx'

const ICON_MAP = {
  patient: { Icon: Users,         bg: 'bg-primary-50 dark:bg-primary-900/20', color: 'text-primary-600 dark:text-primary-400' },
  medicine:{ Icon: Pill,          bg: 'bg-warning-50 dark:bg-warning-900/20', color: 'text-warning-600 dark:text-warning-400' },
  doctor:  { Icon: Stethoscope,   bg: 'bg-success-50 dark:bg-success-900/20', color: 'text-success-600 dark:text-success-400' },
  bed:     { Icon: BedDouble,     bg: 'bg-neutral-100 dark:bg-dark-border',   color: 'text-neutral-600 dark:text-neutral-400' },
  alert:   { Icon: AlertTriangle, bg: 'bg-danger-50 dark:bg-danger-900/20',   color: 'text-danger-600  dark:text-danger-400'  },
  lab:     { Icon: FlaskConical,  bg: 'bg-purple-50 dark:bg-purple-900/20',   color: 'text-purple-600  dark:text-purple-400'  },
}

const Skeleton = () => (
  <div className="flex items-start gap-3 p-2.5">
    <div className="skeleton w-7 h-7 rounded-lg flex-shrink-0" />
    <div className="flex-1 space-y-1.5">
      <div className="skeleton h-3 w-full rounded" />
      <div className="skeleton h-2.5 w-24 rounded" />
    </div>
  </div>
)

export default function ActivityFeed({ activities = [], loading = false }) {
  return (
    <div className="card">
      <div className="px-4 py-3 border-b border-neutral-100 dark:border-dark-border">
        <h2 className="section-title">Recent Activity</h2>
      </div>

      <div className="p-2">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} />)
        ) : activities.length === 0 ? (
          <p className="text-sm text-neutral-500 text-center py-6">No recent activity</p>
        ) : (
          activities.map((activity, i) => {
            const cfg  = ICON_MAP[activity.type] || ICON_MAP.alert
            const { Icon, bg, color } = cfg

            // Support both ISO timestamps and pre-formatted strings
            let timeLabel = activity.time || ''
            if (activity.timestamp) {
              try {
                timeLabel = formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })
              } catch {}
            }

            return (
              <motion.div
                key={activity.id || i}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-neutral-50 dark:hover:bg-dark-border/50 transition-colors"
              >
                <div className={clsx('w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0', bg)}>
                  <Icon className={clsx('w-3.5 h-3.5', color)} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed line-clamp-2">
                    {activity.text}
                  </p>
                  <p className="text-[10px] text-neutral-400 mt-0.5 flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" />
                    {timeLabel}
                  </p>
                </div>
              </motion.div>
            )
          })
        )}
      </div>
    </div>
  )
}
