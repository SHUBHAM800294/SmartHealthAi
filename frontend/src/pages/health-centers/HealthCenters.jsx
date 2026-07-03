import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Building2, MapPin, Users, BedDouble, Pill, Loader2 } from 'lucide-react'
import DataTable from '../../components/common/DataTable'
import { healthCenterAPI } from '../../services/apiService'
import toast from 'react-hot-toast'
import clsx from 'clsx'

export default function HealthCenters() {
  const navigate = useNavigate()
  const [centres, setCentres] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchCenters = async () => {
      setLoading(true)
      try {
        const data = await healthCenterAPI.getAll()
        setCentres(data.health_centers || data.centers || [])
      } catch (err) {
        toast.error(`Error loading health centres: ${err.message}`)
      } finally {
        setLoading(false)
      }
    }
    fetchCenters()
  }, [])

  const columns = [
    { key: 'name',      header: 'Centre Name', sortable: true,
      render: (v, row) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-primary-50 dark:bg-primary-900/20 rounded-xl flex items-center justify-center">
            <Building2 className="w-4 h-4 text-primary-600 dark:text-primary-400" />
          </div>
          <div>
            <p className="font-medium text-neutral-900 dark:text-white">{v}</p>
            <p className="text-xs text-neutral-500">{row.address || `${row.district || 'District'}`}</p>
          </div>
        </div>
      )
    },
    { key: 'type',      header: 'Type',    render: (v) => <span className="badge-primary">{v}</span> },
    { key: 'district',  header: 'District', sortable: true },
    { key: 'today_patients',  header: 'Patients Today', sortable: true },
    { key: 'beds_summary',      header: 'Beds (Occupied/Total)'      },
    { key: 'medicines', header: 'Medicine',
      render: (v, row) => {
        const medStatus = row.status === 'critical' ? 'Critical' : row.status === 'warning' ? 'Low' : 'OK'
        return (
          <span className={clsx(
            'badge',
            medStatus === 'Critical' ? 'badge-danger' : medStatus === 'Low' ? 'badge-warning' : 'badge-success'
          )}>{medStatus}</span>
        )
      }
    },
    { key: 'status',    header: 'Status',
      render: (v) => (
        <span className={clsx(
          'badge',
          v === 'critical' ? 'badge-danger' : v === 'warning' ? 'badge-warning' : 'badge-success'
        )}>
          {(v || 'normal').charAt(0).toUpperCase() + (v || 'normal').slice(1)}
        </span>
      )
    },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="page-header">
        <h1 className="page-title">Health Centres</h1>
        <p className="page-subtitle">Manage PHCs and CHCs across the district</p>
      </div>
      <DataTable
        columns={columns}
        data={centres}
        searchable
        searchKeys={['name', 'district', 'type']}
        onRowClick={(row) => navigate(`/health-centers/${row.id}`)}
      />
    </div>
  )
}

