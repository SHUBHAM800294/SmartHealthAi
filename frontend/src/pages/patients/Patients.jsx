/**
 * Patient Management — Real Firestore data via FastAPI.
 */

import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate }  from 'react-router-dom'
import { motion }       from 'framer-motion'
import { format }       from 'date-fns'
import { Plus, UserCheck, UserX, Activity, Calendar, RefreshCw } from 'lucide-react'
import { patientAPI }   from '../../services/apiService'
import { useAuth }      from '../../context/AuthContext'
import DataTable        from '../../components/common/DataTable'
import StatCard         from '../../components/common/StatCard'
import toast            from 'react-hot-toast'
import clsx             from 'clsx'

const STATUS_CFG = {
  outpatient: { label: 'Outpatient', cls: 'badge-primary'  },
  admitted:   { label: 'Admitted',   cls: 'badge-warning'  },
  discharged: { label: 'Discharged', cls: 'badge-success'  },
  critical:   { label: 'Critical',   cls: 'badge-danger'   },
}

export default function Patients() {
  const navigate                          = useNavigate()
  const { profile }                       = useAuth()
  const [patients,  setPatients]          = useState([])
  const [total,     setTotal]             = useState(0)
  const [loading,   setLoading]           = useState(true)
  const [filter,    setFilter]            = useState('all')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = {
        page: 1,
        page_size: 100,
        ...(filter !== 'all' ? { status: filter } : {}),
        ...(profile?.healthCenterId ? { health_center_id: profile.healthCenterId } : {}),
      }
      const res = await patientAPI.getAll(params)
      setPatients(res.patients || [])
      setTotal(res.total || 0)
    } catch (err) {
      toast.error(`Failed to load patients: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }, [filter, profile?.healthCenterId])

  useEffect(() => { load() }, [load])

  const stats = {
    total:      total,
    admitted:   patients.filter((p) => p.status === 'admitted').length,
    outpatient: patients.filter((p) => p.status === 'outpatient').length,
    discharged: patients.filter((p) => p.status === 'discharged').length,
  }

  const columns = [
    {
      key: 'name', header: 'Patient', sortable: true,
      render: (v, row) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-semibold text-primary-700 dark:text-primary-400">{v?.[0] || '?'}</span>
          </div>
          <div>
            <p className="font-medium text-neutral-900 dark:text-white">{v}</p>
            <p className="text-xs text-neutral-500">{row.age}y • {row.gender === 'M' ? 'Male' : row.gender === 'F' ? 'Female' : 'Other'}</p>
          </div>
        </div>
      ),
    },
    { key: 'phone',          header: 'Phone' },
    { key: 'diagnosis',      header: 'Diagnosis', sortable: true },
    { key: 'health_center_id', header: 'Centre',  sortable: true },
    {
      key: 'last_visit', header: 'Last Visit', sortable: true,
      render: (v) => v ? format(new Date(v), 'dd MMM yyyy') : '—',
    },
    {
      key: 'status', header: 'Status', sortable: true,
      render: (v) => {
        const cfg = STATUS_CFG[v] || STATUS_CFG.outpatient
        return <span className={cfg.cls}>{cfg.label}</span>
      },
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div className="page-header mb-0">
          <h1 className="page-title">Patient Management</h1>
          <p className="page-subtitle">Register, track, and manage patient records</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} disabled={loading} className="btn-secondary btn-sm">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {profile?.role === 'health_centre_admin' && (
            <button onClick={() => navigate('/patients/register')} className="btn-primary">
              <Plus className="w-4 h-4" /> Register Patient
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Total Patients"    value={stats.total}      icon={Activity}  color="primary"  loading={loading} />
        <StatCard title="Admitted"          value={stats.admitted}   icon={UserCheck} color="warning"  loading={loading} />
        <StatCard title="Outpatient"        value={stats.outpatient} icon={Calendar}  color="primary"  loading={loading} />
        <StatCard title="Discharged Today"  value={stats.discharged} icon={UserX}     color="success"  loading={loading} />
      </div>

      <div className="flex gap-2 flex-wrap">
        {['all','outpatient','admitted','discharged'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={clsx(
              'px-4 py-1.5 rounded-xl text-sm font-medium transition-colors capitalize',
              filter === f
                ? 'bg-primary-600 text-white'
                : 'bg-neutral-100 dark:bg-dark-border text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700',
            )}
          >
            {f === 'all' ? 'All Patients' : f}
          </button>
        ))}
      </div>

      <DataTable
        columns={columns}
        data={patients}
        loading={loading}
        searchable
        searchKeys={['name','phone','diagnosis']}
        emptyMessage={loading ? 'Loading...' : 'No patients found'}
        onRowClick={(row) => navigate(`/patients/${row.id}`)}
      />
    </div>
  )
}
