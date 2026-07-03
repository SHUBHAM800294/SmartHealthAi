/**
 * Doctor Management — Real Firestore data via FastAPI.
 */

import React, { useState, useEffect, useCallback } from 'react'
import { motion }     from 'framer-motion'
import { Plus, Stethoscope, CheckCircle, XCircle, Clock, UserCheck, RefreshCw } from 'lucide-react'
import { doctorAPI }  from '../../services/apiService'
import { useAuth }    from '../../context/AuthContext'
import DataTable      from '../../components/common/DataTable'
import StatCard       from '../../components/common/StatCard'
import toast          from 'react-hot-toast'
import clsx           from 'clsx'

export default function Doctors() {
  const { profile }                     = useAuth()
  const [doctors,   setDoctors]         = useState([])
  const [loading,   setLoading]         = useState(true)
  const [marking,   setMarking]         = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = profile?.healthCenterId
        ? { health_center_id: profile.healthCenterId }
        : {}
      const res = await doctorAPI.getAll(params)
      setDoctors(res.doctors || [])
    } catch (err) {
      toast.error(`Failed to load doctors: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }, [profile?.healthCenterId])

  useEffect(() => { load() }, [load])

  const markAttendance = async (id, status) => {
    setMarking(id)
    try {
      await doctorAPI.markAttendance(id, { status, date: new Date().toISOString().split('T')[0] })
      setDoctors((prev) => prev.map((d) => d.id === id ? { ...d, today_status: status } : d))
      toast.success(`Marked ${status}`)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setMarking(null)
    }
  }

  const stats = {
    total:   doctors.length,
    present: doctors.filter((d) => d.today_status === 'present').length,
    absent:  doctors.filter((d) => d.today_status === 'absent').length,
    onLeave: doctors.filter((d) => d.on_leave).length,
  }

  const columns = [
    {
      key: 'name', header: 'Doctor', sortable: true,
      render: (v, row) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center">
            <span className="text-xs font-bold text-primary-700 dark:text-primary-400">{v?.split(' ').pop()?.[0] || 'D'}</span>
          </div>
          <div>
            <p className="font-medium text-neutral-900 dark:text-white">{v}</p>
            <p className="text-xs text-neutral-500">{row.specialization}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'department', header: 'Dept', sortable: true,
      render: (v) => <span className="badge-primary">{v}</span>,
    },
    { key: 'health_center_id', header: 'Centre', sortable: true },
    {
      key: 'shift', header: 'Shift',
      render: (v) => (
        <span className={clsx('badge', v === 'Morning' ? 'bg-warning-100 text-warning-700' : 'bg-primary-100 text-primary-700')}>
          {v}
        </span>
      ),
    },
    {
      key: 'today_status', header: 'Today',
      render: (v, row) =>
        v === 'present'
          ? <span className="badge-success flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Present</span>
          : row.on_leave
          ? <span className="badge-warning flex items-center gap-1"><Clock className="w-3 h-3" /> On Leave</span>
          : <span className="badge-danger flex items-center gap-1"><XCircle className="w-3 h-3" /> Absent</span>,
    },
    {
      key: 'id', header: 'Mark',
      render: (id, row) => (
        <div className="flex items-center gap-1">
          <button
            disabled={marking === id}
            onClick={() => markAttendance(id, 'present')}
            className="p-1.5 rounded-lg hover:bg-success-50 text-success-600 transition-colors disabled:opacity-40"
            title="Mark Present"
          >
            <CheckCircle className="w-3.5 h-3.5" />
          </button>
          <button
            disabled={marking === id}
            onClick={() => markAttendance(id, 'absent')}
            className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600 transition-colors disabled:opacity-40"
            title="Mark Absent"
          >
            <XCircle className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div className="page-header mb-0">
          <h1 className="page-title">Doctor Management</h1>
          <p className="page-subtitle">Attendance: {stats.present}/{stats.total} present today</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} disabled={loading} className="btn-secondary btn-sm">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button className="btn-primary"><Plus className="w-4 h-4" /> Add Doctor</button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Total Doctors"  value={stats.total}   icon={Stethoscope} color="primary"  loading={loading} />
        <StatCard title="Present Today"  value={stats.present} icon={UserCheck}   color="success"  loading={loading} />
        <StatCard title="Absent Today"   value={stats.absent}  icon={XCircle}     color="danger"   loading={loading} />
        <StatCard title="On Leave"       value={stats.onLeave} icon={Clock}       color="warning"  loading={loading} />
      </div>

      <DataTable
        columns={columns}
        data={doctors}
        loading={loading}
        searchable
        searchKeys={['name','department','specialization']}
        emptyMessage={loading ? 'Loading...' : 'No doctors found'}
      />
    </div>
  )
}
