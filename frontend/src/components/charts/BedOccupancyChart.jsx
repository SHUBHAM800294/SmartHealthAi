/**
 * Bed Occupancy — Donut chart. Accepts real data props.
 */

import React from 'react'
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts'

const COLORS = {
  occupied:    '#3b82f6',
  available:   '#22c55e',
  reserved:    '#f59e0b',
  maintenance: '#94a3b8',
}

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null
  const { name, value } = payload[0].payload
  return (
    <div className="bg-white dark:bg-dark-surface border border-neutral-100 dark:border-dark-border rounded-xl shadow-card p-2.5">
      <p className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
        {name}: <strong>{value}</strong>
      </p>
    </div>
  )
}

export default function BedOccupancyChart({ data, loading, height = 200 }) {
  if (loading) return <div className="skeleton rounded-xl" style={{ height }} />

  // data from backend: { occupied, available, reserved, maintenance }
  const chartData = data
    ? Object.entries(data)
        .filter(([, v]) => v > 0)
        .map(([name, value]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), value }))
    : []

  const total = chartData.reduce((s, d) => s + d.value, 0)

  if (chartData.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-xl bg-neutral-50 dark:bg-dark-bg text-neutral-400 text-sm"
        style={{ height }}
      >
        No bed data available
      </div>
    )
  }

  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={80}
            paddingAngle={3}
            dataKey="value"
            strokeWidth={0}
          >
            {chartData.map((entry, i) => (
              <Cell key={i} fill={COLORS[entry.name.toLowerCase()] || '#94a3b8'} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend
            formatter={(v) => <span style={{ fontSize: 11 }}>{v}</span>}
            iconType="circle"
            iconSize={6}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ paddingBottom: 24 }}>
        <div className="text-center">
          <p className="text-2xl font-bold text-neutral-900 dark:text-white">{total}</p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">Total</p>
        </div>
      </div>
    </div>
  )
}
