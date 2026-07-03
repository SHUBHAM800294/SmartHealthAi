/**
 * Medicine Inventory Management
 * All data fetched from FastAPI → Firestore. No mock data.
 */

import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate }   from 'react-router-dom'
import { motion }        from 'framer-motion'
import { useForm }       from 'react-hook-form'
import toast             from 'react-hot-toast'
import {
  Plus, Filter, Pill, AlertTriangle, Package,
  Calendar, RefreshCw, X, Edit2, Trash2,
} from 'lucide-react'
import { useAuth }       from '../../context/AuthContext'
import { medicineAPI }   from '../../services/apiService'
import DataTable         from '../../components/common/DataTable'
import StatCard          from '../../components/common/StatCard'
import clsx              from 'clsx'
import { format, differenceInDays } from 'date-fns'

const CATEGORIES = [
  'Antibiotics','Analgesics','Antivirals','Antifungals','Antimalaria',
  'Antidiabetics','Antihypertensives','Vaccines','ORS/Fluids','Vitamins',
  'Antacids','Antihistamines','Antiseptics','Surgical Supplies','Other',
]

export default function Medicines() {
  const { profile }                     = useAuth()
  const navigate                        = useNavigate()

  const [medicines,     setMedicines]   = useState([])
  const [total,         setTotal]       = useState(0)
  const [loading,       setLoading]     = useState(true)
  const [showModal,     setShowModal]   = useState(false)
  const [editItem,      setEditItem]    = useState(null)
  const [filterCat,     setFilterCat]   = useState('all')
  const [filterStatus,  setFilterStatus]= useState('all')
  const [page,          setPage]        = useState(1)
  const PAGE_SIZE = 50

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = {
        page,
        page_size: PAGE_SIZE,
        ...(filterCat    !== 'all' ? { category: filterCat }    : {}),
        ...(filterStatus !== 'all' ? { status:   filterStatus } : {}),
        ...(profile?.healthCenterId ? { health_center_id: profile.healthCenterId } : {}),
      }
      const res = await medicineAPI.getAll(params)
      setMedicines(res.medicines || [])
      setTotal(res.total || 0)
    } catch (err) {
      toast.error(`Failed to load medicines: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }, [page, filterCat, filterStatus, profile?.healthCenterId])

  useEffect(() => { load() }, [load])

  // Stats derived from current page; ideally backend provides totals
  const stats = {
    total:       total,
    critical:    medicines.filter((m) => m.status === 'critical').length,
    warning:     medicines.filter((m) => m.status === 'warning').length,
    expiringSoon:medicines.filter((m) => {
      if (!m.expiry_date) return false
      const d = differenceInDays(new Date(m.expiry_date), new Date())
      return d >= 0 && d <= 30
    }).length,
  }

  const handleSave = async (data) => {
    try {
      if (editItem) {
        await medicineAPI.update(editItem.id, data)
        toast.success('Medicine updated')
      } else {
        await medicineAPI.create({
          ...data,
          health_center_id: profile?.healthCenterId,
        })
        toast.success('Medicine added')
      }
      setShowModal(false)
      setEditItem(null)
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this medicine record?')) return
    try {
      await medicineAPI.delete(id)
      toast.success('Medicine deleted')
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  const getStatusBadge = (med) => {
    const days = med.expiry_date
      ? differenceInDays(new Date(med.expiry_date), new Date())
      : null

    if (med.status === 'critical' || (days !== null && days < 0))
      return <span className="badge-danger">Critical</span>
    if (med.status === 'warning' || (days !== null && days <= 30))
      return <span className="badge-warning">Warning</span>
    return <span className="badge-success">Normal</span>
  }

  const columns = [
    {
      key: 'name', header: 'Medicine Name', sortable: true,
      render: (v, row) => (
        <div>
          <p className="font-medium text-neutral-900 dark:text-white">{v}</p>
          <p className="text-xs text-neutral-500">{row.batch_no || '—'}</p>
        </div>
      ),
    },
    {
      key: 'category', header: 'Category', sortable: true,
      render: (v) => <span className="badge-neutral">{v}</span>,
    },
    {
      key: 'quantity', header: 'Qty', sortable: true,
      render: (v, row) => (
        <div>
          <span className={clsx(
            'font-semibold',
            v <= (row.min_stock || 0) * 0.5 ? 'text-danger-600 dark:text-danger-400' :
            v <= (row.min_stock || 0)        ? 'text-warning-600 dark:text-warning-400' :
                                               'text-success-600 dark:text-success-400',
          )}>
            {v} {row.unit}
          </span>
          <p className="text-xs text-neutral-500">Min: {row.min_stock}</p>
        </div>
      ),
    },
    {
      key: 'expiry_date', header: 'Expiry', sortable: true,
      render: (v) => {
        if (!v) return '—'
        const days = differenceInDays(new Date(v), new Date())
        return (
          <div>
            <p className="text-sm">{format(new Date(v), 'dd MMM yyyy')}</p>
            <p className={clsx(
              'text-xs',
              days < 0   ? 'text-danger-600 dark:text-danger-400 font-medium' :
              days <= 30 ? 'text-warning-600 dark:text-warning-400' :
                           'text-neutral-500',
            )}>
              {days < 0 ? 'Expired!' : days <= 30 ? `${days}d left` : `${days}d`}
            </p>
          </div>
        )
      },
    },
    { key: 'supplier', header: 'Supplier', sortable: true },
    {
      key: 'status', header: 'Status',
      render: (_, row) => getStatusBadge(row),
    },
    {
      key: 'actions', header: 'Actions', width: '80px',
      render: (_, row) => (
        <div className="flex items-center gap-1">
          <button
            onClick={(e) => { e.stopPropagation(); setEditItem(row); setShowModal(true) }}
            className="p-1.5 rounded-lg hover:bg-primary-50 dark:hover:bg-primary-900/20 text-primary-600"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); handleDelete(row.id) }}
            className="p-1.5 rounded-lg hover:bg-danger-50 dark:hover:bg-danger-900/20 text-danger-600"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div className="page-header mb-0">
          <h1 className="page-title">Medicine Inventory</h1>
          <p className="page-subtitle">Track stock, expiry, and supplier information</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} disabled={loading} className="btn-secondary btn-sm">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button onClick={() => { setEditItem(null); setShowModal(true) }} className="btn-primary">
            <Plus className="w-4 h-4" /> Add Medicine
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Total Medicines"  value={stats.total}        icon={Pill}          color="primary"  loading={loading} />
        <StatCard title="Critical Stock"   value={stats.critical}     icon={AlertTriangle} color="danger"   loading={loading} />
        <StatCard title="Low Stock"        value={stats.warning}      icon={Package}       color="warning"  loading={loading} />
        <StatCard title="Expiring ≤ 30d"   value={stats.expiringSoon} icon={Calendar}      color="warning"  loading={loading} />
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-neutral-500" />
          <select
            value={filterCat}
            onChange={(e) => { setFilterCat(e.target.value); setPage(1) }}
            className="input py-1.5 text-sm w-auto"
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <select
          value={filterStatus}
          onChange={(e) => { setFilterStatus(e.target.value); setPage(1) }}
          className="input py-1.5 text-sm w-auto"
        >
          <option value="all">All Status</option>
          <option value="critical">Critical</option>
          <option value="warning">Warning</option>
          <option value="normal">Normal</option>
        </select>

        {stats.critical > 0 && (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-danger-50 dark:bg-danger-900/20 border border-danger-200 dark:border-danger-800 rounded-xl">
            <AlertTriangle className="w-3.5 h-3.5 text-danger-600" />
            <span className="text-xs font-medium text-danger-700 dark:text-danger-300">
              {stats.critical} medicines need immediate restocking
            </span>
          </div>
        )}
      </div>

      <DataTable
        columns={columns}
        data={medicines}
        loading={loading}
        searchable
        searchKeys={['name', 'category', 'supplier', 'batch_no']}
        emptyMessage={loading ? 'Loading...' : 'No medicines found'}
        onRowClick={(row) => navigate(`/medicines/${row.id}`)}
      />

      {showModal && (
        <MedicineModal
          item={editItem}
          onClose={() => { setShowModal(false); setEditItem(null) }}
          onSave={handleSave}
        />
      )}
    </div>
  )
}

// -------------------------------------------------------
// Add / Edit Modal
// -------------------------------------------------------
function MedicineModal({ item, onClose, onSave }) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: item
      ? {
          name:        item.name,
          category:    item.category,
          unit:        item.unit,
          quantity:    item.quantity,
          min_stock:   item.min_stock,
          expiry_date: item.expiry_date,
          batch_no:    item.batch_no,
          supplier:    item.supplier,
        }
      : {},
  })

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white dark:bg-dark-surface rounded-2xl shadow-card-lg w-full max-w-lg overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-100 dark:border-dark-border">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">
            {item ? 'Edit Medicine' : 'Add Medicine'}
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-dark-border">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSave)} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Medicine Name *</label>
              <input
                className={`input ${errors.name ? 'input-error' : ''}`}
                placeholder="e.g. Amoxicillin 500mg"
                {...register('name', { required: 'Required' })}
              />
              {errors.name && <p className="text-xs text-danger-600 mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="label">Category *</label>
              <select
                className={`input ${errors.category ? 'input-error' : ''}`}
                {...register('category', { required: 'Required' })}
              >
                <option value="">Select</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              {errors.category && <p className="text-xs text-danger-600 mt-1">{errors.category.message}</p>}
            </div>
            <div>
              <label className="label">Unit</label>
              <select className="input" {...register('unit')}>
                <option value="tablets">Tablets</option>
                <option value="capsules">Capsules</option>
                <option value="packets">Packets</option>
                <option value="vials">Vials</option>
                <option value="bottles">Bottles</option>
                <option value="injections">Injections</option>
              </select>
            </div>
            <div>
              <label className="label">Current Quantity *</label>
              <input
                type="number"
                className={`input ${errors.quantity ? 'input-error' : ''}`}
                {...register('quantity', { required: 'Required', min: 0, valueAsNumber: true })}
              />
              {errors.quantity && <p className="text-xs text-danger-600 mt-1">{errors.quantity.message}</p>}
            </div>
            <div>
              <label className="label">Minimum Stock *</label>
              <input
                type="number"
                className={`input ${errors.min_stock ? 'input-error' : ''}`}
                {...register('min_stock', { required: 'Required', min: 0, valueAsNumber: true })}
              />
              {errors.min_stock && <p className="text-xs text-danger-600 mt-1">{errors.min_stock.message}</p>}
            </div>
            <div>
              <label className="label">Expiry Date *</label>
              <input
                type="date"
                className={`input ${errors.expiry_date ? 'input-error' : ''}`}
                {...register('expiry_date', { required: 'Required' })}
              />
              {errors.expiry_date && <p className="text-xs text-danger-600 mt-1">{errors.expiry_date.message}</p>}
            </div>
            <div>
              <label className="label">Batch Number</label>
              <input className="input" placeholder="e.g. SP2024A" {...register('batch_no')} />
            </div>
            <div className="col-span-2">
              <label className="label">Supplier</label>
              <input className="input" placeholder="e.g. Sun Pharma" {...register('supplier')} />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={isSubmitting} className="btn-primary flex-1">
              {isSubmitting ? 'Saving...' : item ? 'Update' : 'Add Medicine'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  )
}
