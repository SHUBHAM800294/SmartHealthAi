/**
 * Patient Trend Chart — uses data from backend.
 * Falls back to empty state when data is null/loading.
 */

import React from 'react'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts'
import { useTheme } from '../../context/ThemeContext'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white dark:bg-dark-surface border border-neutral-100 dark:border-dark-border rounded-xl shadow-card-lg p-3">
      <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 text-xs">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-neutral-600 dark:text-neutral-400">{p.name}:</span>
          <span className="font-semibold text-neutral-900 dark:text-white">{p.value}</span>
        </div>
      ))}
    </div>
  )
}

export default function PatientTrendChart({ data, loading, height = 220 }) {
  const { isDark }   = useTheme()
  const gridColor    = isDark ? '#334155' : '#f1f5f9'
  const axisColor    = isDark ? '#64748b' : '#94a3b8'

  if (loading) {
    return <div className="skeleton rounded-xl" style={{ height }} />
  }

  if (!data || data.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-xl bg-neutral-50 dark:bg-dark-bg text-neutral-400 text-sm"
        style={{ height }}
      >
        No trend data available
      </div>
    )
  }

  // Detect keys dynamically (backend may send PHC/CHC or different keys)
  const sampleKeys = Object.keys(data[0]).filter((k) => k !== 'day' && k !== 'date')

  const COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#f43f5e', '#8b5cf6']

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
        <defs>
          {sampleKeys.map((k, i) => (
            <linearGradient key={k} id={`grad-${k}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor={COLORS[i % COLORS.length]} stopOpacity={0.15} />
              <stop offset="95%" stopColor={COLORS[i % COLORS.length]} stopOpacity={0}    />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
        <XAxis
          dataKey={data[0]?.day !== undefined ? 'day' : 'date'}
          tick={{ fill: axisColor, fontSize: 11 }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip content={<CustomTooltip />} />
        <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} iconType="circle" iconSize={6} />
        {sampleKeys.map((k, i) => (
          <Area
            key={k}
            type="monotone"
            dataKey={k}
            stroke={COLORS[i % COLORS.length]}
            strokeWidth={2}
            fill={`url(#grad-${k})`}
            dot={false}
            activeDot={{ r: 4 }}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  )
}
