/**
 * Laboratory Management — Real data from FastAPI.
 */

import React, { useState, useEffect, useCallback } from 'react'
import { motion }    from 'framer-motion'
import { FlaskConical, Plus, CheckCircle, XCircle, AlertTriangle, RefreshCw } from 'lucide-react'
import { labAPI }    from '../../services/apiService'
import { useAuth }   from '../../context/AuthContext'
import DataTable     from '../../components/common/DataTable'
import StatCard      from '../../components/common/StatCard'
import toast         from 'react-hot-toast'
import clsx          from 'clsx'

const STATUS_CFG = {
  available:   { label: 'Available',   cls: 'badge-success', Icon: CheckCircle  },
  unavailable: { label: 'Unavailable', cls: 'badge-danger',  Icon: XCircle      },
  maintenance: { label: 'Maintenance', cls: 'badge-warning', Icon: AlertTriangle },
}

const QUEUE_CFG = {
  waiting:    { label: 'Waiting',    cls: 'badge-neutral' },
  processing: { label: 'Processing', cls: 'badge-warning' },
  completed:  { label: 'Completed',  cls: 'badge-success' },
}

export default function Laboratory() {
  const { profile }                      = useAuth()
  const [tests,      setTests]           = useState([])
  const [queue,      setQueue]           = useState([])
  const [loading,    setLoading]         = useState(true)
  const [activeTab,  setActiveTab]       = useState('tests')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const cid = profile?.healthCenterId
      const [testsRes, queueRes] = await Promise.all([
        labAPI.getTests(cid ? { health_center_id: cid } : {}),
        labAPI.getSampleQueue(cid),
      ])
      setTests(testsRes.tests || [])
      setQueue(queueRes.queue || [])
    } catch (err) {
      toast.error(`Failed to load laboratory data: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }, [profile?.healthCenterId])

  useEffect(() => { load() }, [load])

  const stats = {
    available:   tests.filter((t) => t.status === 'available').length,
    unavailable: tests.filter((t) => t.status === 'unavailable').length,
    maintenance: tests.filter((t) => t.status === 'maintenance').length,
    queueCount:  queue.filter((q) => q.status !== 'completed').length,
  }

  const testColumns = [
    {
      key: 'name', header: 'Test Name', sortable: true,
      render: (v, row) => (
        <div>
          <p className="font-medium text-neutral-900 dark:text-white">{v}</p>
          <p className="text-xs text-neutral-500">{row.type}</p>
        </div>
      ),
    },
    { key: 'machine',    header: 'Machine'    },
    { key: 'turnaround', header: 'Turnaround' },
    {
      key: 'queue_count', header: 'Queue',
      render: (v, row) => row.status === 'available' ? <span className="font-semibold">{v ?? 0}</span> : '—',
    },
    {
      key: 'cost', header: 'Cost (₹)', sortable: true,
      render: (v) => `₹${v ?? '—'}`,
    },
    {
      key: 'status', header: 'Status',
      render: (v) => {
        const cfg = STATUS_CFG[v] || STATUS_CFG.unavailable
        return <span className={cfg.cls}>{cfg.label}</span>
      },
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div className="page-header mb-0">
          <h1 className="page-title">Laboratory</h1>
          <p className="page-subtitle">Tests, machines, and sample queue</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} disabled={loading} className="btn-secondary btn-sm">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button className="btn-primary"><Plus className="w-4 h-4" /> Add Test</button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Available Tests" value={stats.available}   icon={CheckCircle}  color="success" loading={loading} />
        <StatCard title="Unavailable"     value={stats.unavailable} icon={XCircle}      color="danger"  loading={loading} />
        <StatCard title="Maintenance"     value={stats.maintenance} icon={AlertTriangle} color="warning" loading={loading} />
        <StatCard title="Queue"           value={stats.queueCount}  icon={FlaskConical} color="primary" loading={loading} />
      </div>

      <div className="flex gap-1 bg-neutral-100 dark:bg-dark-border p-1 rounded-xl w-fit">
        {['tests','sample-queue'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={clsx(
              'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
              activeTab === tab
                ? 'bg-white dark:bg-dark-surface text-primary-700 dark:text-primary-400 shadow-sm'
                : 'text-neutral-600 dark:text-neutral-400',
            )}
          >
            {tab === 'tests' ? 'Tests' : 'Sample Queue'}
          </button>
        ))}
      </div>

      {activeTab === 'tests' ? (
        <DataTable
          columns={testColumns}
          data={tests}
          loading={loading}
          searchable
          searchKeys={['name','type','machine']}
          emptyMessage={loading ? 'Loading...' : 'No tests configured'}
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-neutral-100 dark:border-dark-border">
            <h2 className="section-title">Sample Queue — Today</h2>
          </div>
          {loading ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="skeleton h-12 rounded-xl" />
              ))}
            </div>
          ) : queue.length === 0 ? (
            <p className="text-center text-sm text-neutral-500 py-8">No samples in queue</p>
          ) : (
            <div className="divide-y divide-neutral-50 dark:divide-dark-border">
              {queue.map((item, i) => (
                <motion.div
                  key={item.id || i}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.04 }}
                  className="flex items-center gap-4 px-4 py-3"
                >
                  <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/30 rounded-xl flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-bold text-primary-700 dark:text-primary-400">{item.token || i+1}</span>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-neutral-900 dark:text-white">{item.patient_name}</p>
                    <p className="text-xs text-neutral-500">{item.test_name} • {item.time || '—'}</p>
                  </div>
                  <span className={QUEUE_CFG[item.status]?.cls || 'badge-neutral'}>
                    {QUEUE_CFG[item.status]?.label || item.status}
                  </span>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
