/**
 * Medicine Status — Horizontal bar chart. Accepts real data props.
 */

import React from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell,
} from 'recharts'
import { useTheme } from '../../context/ThemeContext'

const getColor = (stock) => {
  if (stock <= 15) return '#f43f5e'
  if (stock <= 40) return '#f59e0b'
  return '#22c55e'
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white dark:bg-dark-surface border border-neutral-100 dark:border-dark-border rounded-xl shadow-card p-2.5">
      <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">{label}</p>
      <p className="text-xs text-neutral-600 dark:text-neutral-400">
        Stock: <strong>{payload[0].value}%</strong>
      </p>
    </div>
  )
}

export default function MedicineStatusChart({ data, loading, height = 200 }) {
  const { isDark }  = useTheme()
  const gridColor   = isDark ? '#334155' : '#f1f5f9'
  const axisColor   = isDark ? '#64748b' : '#94a3b8'

  if (loading) return <div className="skeleton rounded-xl" style={{ height }} />

  if (!data || data.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-xl bg-neutral-50 dark:bg-dark-bg text-neutral-400 text-sm"
        style={{ height }}
      >
        No medicine data available
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 10, bottom: 0, left: 70 }} barSize={10}>
        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
        <XAxis
          type="number"
          domain={[0, 100]}
          tick={{ fill: axisColor, fontSize: 10 }}
          axisLine={false}
          tickLine={false}
          unit="%"
        />
        <YAxis
          type="category"
          dataKey="category"
          tick={{ fill: axisColor, fontSize: 10 }}
          axisLine={false}
          tickLine={false}
          width={70}
        />
        <Tooltip content={<CustomTooltip />} />
        <Bar dataKey="stock" radius={[0, 5, 5, 0]}>
          {data.map((entry, i) => (
            <Cell key={i} fill={getColor(entry.stock)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
