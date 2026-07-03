/**
 * Stat Card — Reusable KPI card with trend indicator
 */

import React from 'react'
import { motion } from 'framer-motion'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import clsx from 'clsx'

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,        // number: positive = up, negative = down, 0 = flat
  trendLabel,
  color = 'primary',  // 'primary' | 'success' | 'warning' | 'danger'
  loading = false,
  onClick,
  className,
}) {
  const colorMap = {
    primary: {
      bg:   'bg-primary-50 dark:bg-primary-900/20',
      icon: 'text-primary-600 dark:text-primary-400',
      ring: 'ring-primary-200 dark:ring-primary-800',
    },
    success: {
      bg:   'bg-success-50 dark:bg-success-900/20',
      icon: 'text-success-600 dark:text-success-400',
      ring: 'ring-success-200 dark:ring-success-800',
    },
    warning: {
      bg:   'bg-warning-50 dark:bg-warning-900/20',
      icon: 'text-warning-600 dark:text-warning-400',
      ring: 'ring-warning-200 dark:ring-warning-800',
    },
    danger: {
      bg:   'bg-danger-50 dark:bg-danger-900/20',
      icon: 'text-danger-600 dark:text-danger-400',
      ring: 'ring-danger-200 dark:ring-danger-800',
    },
  }

  const colors = colorMap[color] || colorMap.primary

  if (loading) {
    return (
      <div className={clsx('card p-5', className)}>
        <div className="flex items-start justify-between mb-4">
          <div className="skeleton w-10 h-10 rounded-xl" />
          <div className="skeleton w-16 h-5 rounded-lg" />
        </div>
        <div className="skeleton w-24 h-8 rounded-lg mb-2" />
        <div className="skeleton w-32 h-4 rounded-lg" />
      </div>
    )
  }

  return (
    <motion.div
      whileHover={onClick ? { y: -2 } : {}}
      onClick={onClick}
      className={clsx(
        'card p-5 transition-all duration-200',
        onClick && 'cursor-pointer hover:shadow-card-md',
        className
      )}
    >
      <div className="flex items-start justify-between mb-4">
        {/* Icon */}
        {Icon && (
          <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center', colors.bg)}>
            <Icon className={clsx('w-5 h-5', colors.icon)} />
          </div>
        )}

        {/* Trend */}
        {trend !== undefined && (
          <div className={clsx(
            'flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg',
            trend > 0  && 'bg-success-50 text-success-700 dark:bg-success-900/20 dark:text-success-400',
            trend < 0  && 'bg-danger-50  text-danger-700  dark:bg-danger-900/20  dark:text-danger-400',
            trend === 0 && 'bg-neutral-100 text-neutral-600 dark:bg-dark-border dark:text-neutral-400',
          )}>
            {trend > 0  && <TrendingUp   className="w-3 h-3" />}
            {trend < 0  && <TrendingDown className="w-3 h-3" />}
            {trend === 0 && <Minus       className="w-3 h-3" />}
            {trendLabel || `${Math.abs(trend)}%`}
          </div>
        )}
      </div>

      {/* Value */}
      <p className="text-2xl font-bold text-neutral-900 dark:text-white mb-1">
        {value ?? '—'}
      </p>

      {/* Title */}
      <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
        {title}
      </p>

      {/* Subtitle */}
      {subtitle && (
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
          {subtitle}
        </p>
      )}
    </motion.div>
  )
}
