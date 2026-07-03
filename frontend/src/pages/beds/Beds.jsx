/**
 * Bed Management — Real data from FastAPI. No mocks.
 */

import React, { useState, useEffect, useCallback } from 'react'
import { motion }   from 'framer-motion'
import { BedDouble, CheckCircle, X, Clock, RefreshCw } from 'lucide-react'
import { bedAPI }   from '../../services/apiService'
import { useAuth }  from '../../context/AuthContext'
import StatCard     from '../../components/common/StatCard'
import toast        from 'react-hot-toast'
import clsx         from 'clsx'

const BED_TYPES = ['General','Emergency','ICU','Maternity','Pediatric']

const STATUS_CFG = {
  available:   { color: 'bg-success-100 dark:bg-success-900/30 border-success-300 dark:border-success-700', dot: 'bg-success-500'  },
  occupied:    { color: 'bg-warning-50 dark:bg-warning-900/20 border-warning-200 dark:border-warning-800',  dot: 'bg-warning-500'  },
  maintenance: { color: 'bg-neutral-100 dark:bg-dark-border border-neutral-200 dark:border-neutral-700',   dot: 'bg-neutral-400'  },
}

export default function Beds() {
  const { profile }                     = useAuth()
  const [beds,       setBeds]           = useState([])
  const [loading,    setLoading]        = useState(true)
  const [filterType, setFilterType]     = useState('all')
  const [selected,   setSelected]       = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = profile?.healthCenterId
        ? { health_center_id: profile.healthCenterId }
        : {}
      const res = await bedAPI.getAll(params)
      setBeds(res.beds || [])
    } catch (err) {
      toast.error(`Failed to load beds: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }, [profile?.healthCenterId])

  useEffect(() => { load() }, [load])

  const stats = {
    total:       beds.length,
    available:   beds.filter((b) => b.status === 'available').length,
    occupied:    beds.filter((b) => b.status === 'occupied').length,
    maintenance: beds.filter((b) => b.status === 'maintenance').length,
  }

  const occupancyRate = stats.total
    ? Math.round((stats.occupied / stats.total) * 100)
    : 0

  const filtered = filterType === 'all'
    ? beds
    : beds.filter((b) => b.type === filterType)

  const handleAllocate = async (bedId, patientName) => {
    try {
      await bedAPI.allocate(bedId, { patient_name: patientName, allocated_at: new Date().toISOString() })
      toast.success(`Bed allocated to ${patientName}`)
      setSelected(null)
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  const handleDischarge = async (bedId) => {
    try {
      await bedAPI.discharge(bedId)
      toast.success('Patient discharged, bed freed')
      setSelected(null)
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div className="page-header mb-0">
          <h1 className="page-title">Bed Management</h1>
          <p className="page-subtitle">{occupancyRate}% occupancy • {stats.available} available</p>
        </div>
        <button onClick={load} disabled={loading} className="btn-secondary btn-sm">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Total Beds"    value={stats.total}       icon={BedDouble}   color="primary"  loading={loading} />
        <StatCard title="Available"     value={stats.available}   icon={CheckCircle} color="success"  loading={loading} />
        <StatCard title="Occupied"      value={stats.occupied}    icon={BedDouble}   color={occupancyRate > 85 ? 'danger' : 'warning'} loading={loading} />
        <StatCard title="Maintenance"   value={stats.maintenance} icon={Clock}       color="neutral"  loading={loading} />
      </div>

      {/* Occupancy bar */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="section-title">Bed Occupancy</h2>
          <span className={clsx('badge text-sm font-semibold',
            occupancyRate > 90 ? 'badge-danger' : occupancyRate > 75 ? 'badge-warning' : 'badge-success',
          )}>
            {occupancyRate}%
          </span>
        </div>
        <div className="w-full h-3 bg-neutral-100 dark:bg-dark-border rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${occupancyRate}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className={clsx('h-full rounded-full',
              occupancyRate > 90 ? 'bg-danger-500' :
              occupancyRate > 75 ? 'bg-warning-500' : 'bg-success-500',
            )}
          />
        </div>
      </div>

      {/* Bed grid */}
      <div className="card p-5">
        <div className="flex gap-2 flex-wrap mb-5">
          {['all', ...BED_TYPES].map((type) => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={clsx(
                'px-3 py-1.5 rounded-xl text-xs font-medium transition-colors',
                filterType === type
                  ? 'bg-primary-600 text-white'
                  : 'bg-neutral-100 dark:bg-dark-border text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200',
              )}
            >
              {type === 'all' ? 'All' : type}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2">
            {Array.from({ length: 30 }).map((_, i) => (
              <div key={i} className="aspect-square skeleton rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2">
            {filtered.map((bed, i) => {
              const cfg = STATUS_CFG[bed.status] || STATUS_CFG.available
              return (
                <motion.button
                  key={bed.id}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.008 }}
                  whileHover={{ scale: bed.status !== 'maintenance' ? 1.06 : 1 }}
                  onClick={() => bed.status !== 'maintenance' && setSelected(bed)}
                  disabled={bed.status === 'maintenance'}
                  className={clsx(
                    'aspect-square flex flex-col items-center justify-center rounded-xl border-2 transition-all p-1',
                    cfg.color,
                    bed.status === 'maintenance' ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:shadow-md',
                  )}
                  title={`${bed.number} — ${bed.status}${bed.patient_name ? `: ${bed.patient_name}` : ''}`}
                >
                  <span className={clsx('w-2 h-2 rounded-full mb-1', cfg.dot)} />
                  <span className="text-[9px] font-semibold text-neutral-700 dark:text-neutral-300 leading-none">
                    {bed.number}
                  </span>
                </motion.button>
              )
            })}
          </div>
        )}
      </div>

      {selected && (
        <BedModal
          bed={selected}
          onClose={() => setSelected(null)}
          onAllocate={handleAllocate}
          onDischarge={handleDischarge}
        />
      )}
    </div>
  )
}

function BedModal({ bed, onClose, onAllocate, onDischarge }) {
  const [patientName, setPatientName] = useState('')

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white dark:bg-dark-surface rounded-2xl shadow-card-lg w-full max-w-sm p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">Bed {bed.number}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-dark-border">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 mb-5 text-sm">
          <div className="flex justify-between">
            <span className="text-neutral-500">Type:</span>
            <span className="font-medium">{bed.type}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-500">Status:</span>
            <span className={clsx('badge', bed.status === 'available' ? 'badge-success' : 'badge-warning')}>
              {bed.status}
            </span>
          </div>
          {bed.patient_name && (
            <div className="flex justify-between">
              <span className="text-neutral-500">Patient:</span>
              <span className="font-medium">{bed.patient_name}</span>
            </div>
          )}
        </div>

        {bed.status === 'available' ? (
          <div className="space-y-3">
            <input
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              className="input"
              placeholder="Enter patient name..."
            />
            <button
              onClick={() => patientName.trim() && onAllocate(bed.id, patientName.trim())}
              disabled={!patientName.trim()}
              className="btn-primary w-full"
            >
              Allocate Bed
            </button>
          </div>
        ) : (
          <button onClick={() => onDischarge(bed.id)} className="btn-success w-full">
            Discharge & Free Bed
          </button>
        )}
      </motion.div>
    </div>
  )
}
