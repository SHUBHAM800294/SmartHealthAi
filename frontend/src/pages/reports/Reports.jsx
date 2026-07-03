/**
 * Reports — Generate AI-powered PDF reports
 */

import React, { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { FileBarChart2, Download, Sparkles, Loader2, Calendar, Building2, FileText, BarChart2, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import { reportAPI } from '../../services/apiService'
import clsx from 'clsx'

const REPORT_TYPES = [
  { id: 'district-summary',  label: 'District Summary',  icon: Building2,      description: 'Complete district health status overview with AI analysis', color: 'primary'  },
  { id: 'hospital-summary',  label: 'Hospital Summary',  icon: FileText,       description: 'Individual health centre detailed report',                  color: 'success'  },
  { id: 'weekly',            label: 'Weekly Report',     icon: Calendar,       description: 'Weekly trend analysis and performance comparison',          color: 'warning'  },
  { id: 'monthly',           label: 'Monthly Report',    icon: BarChart2,      description: 'Monthly statistics with disease trends and predictions',    color: 'primary'  },
  { id: 'ai-insights',       label: 'AI Insights Report',icon: Sparkles,       description: 'AI-generated operational recommendations and forecasts',   color: 'danger'   },
]

const COLOR_MAP = {
  primary: { bg: 'bg-primary-50 dark:bg-primary-900/20', icon: 'text-primary-600 dark:text-primary-400', border: 'border-primary-200 dark:border-primary-800' },
  success: { bg: 'bg-success-50 dark:bg-success-900/20', icon: 'text-success-600 dark:text-success-400', border: 'border-success-200 dark:border-success-800' },
  warning: { bg: 'bg-warning-50 dark:bg-warning-900/20', icon: 'text-warning-600 dark:text-warning-400', border: 'border-warning-200 dark:border-warning-800' },
  danger:  { bg: 'bg-danger-50  dark:bg-danger-900/20',  icon: 'text-danger-600  dark:text-danger-400',  border: 'border-danger-200  dark:border-danger-800'  },
}

export default function Reports() {
  const [reports, setReports]       = useState([])
  const [generating, setGenerating] = useState(null)
  const [loading, setLoading]       = useState(true)

  const loadReports = useCallback(async () => {
    setLoading(true)
    try {
      const res = await reportAPI.getAll()
      setReports(res || [])
    } catch (err) {
      toast.error(`Failed to load reports: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadReports()
  }, [loadReports])

  const handleGenerate = async (type) => {
    setGenerating(type)
    try {
      await reportAPI.generate(type, {})
      toast.success(`${type.replace("-", " ").title()} report generated successfully!`)
      loadReports()
    } catch (err) {
      toast.error(`Report generation failed: ${err.message}`)
    } finally {
      setGenerating(null)
    }
  }

  const handleDownload = async (id, filename) => {
    try {
      const blob = await reportAPI.download(id)
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', filename || `report_${id}.pdf`)
      document.body.appendChild(link)
      link.click()
      link.parentNode.removeChild(link)
      toast.success('Download started')
    } catch (err) {
      toast.error(`Download failed: ${err.message}`)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div className="page-header mb-0">
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">Generate AI-powered health reports for the district</p>
        </div>
        <button onClick={loadReports} disabled={loading} className="btn-secondary btn-sm p-2 rounded-xl">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Report Types */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {REPORT_TYPES.map((report, i) => {
          const cfg    = COLOR_MAP[report.color]
          const Icon   = report.icon
          const isLoading = generating === report.id

          return (
            <motion.div
              key={report.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className={clsx('card p-5 border-2', cfg.border, 'hover:shadow-card-md transition-all')}
            >
              <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center mb-3', cfg.bg)}>
                <Icon className={clsx('w-5 h-5', cfg.icon)} />
              </div>
              <h3 className="font-semibold text-neutral-900 dark:text-white mb-1">{report.label}</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-4 leading-relaxed">{report.description}</p>
              <button
                onClick={() => handleGenerate(report.id)}
                disabled={!!generating}
                className={clsx(
                  'w-full btn text-sm',
                  report.color === 'primary' ? 'btn-primary' :
                  report.color === 'success' ? 'btn-success' :
                  'btn-secondary'
                )}
              >
                {isLoading ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Generating...</>
                ) : (
                  <><Sparkles className="w-4 h-4" /> Generate Report</>
                )}
              </button>
            </motion.div>
          )
        })}
      </div>

      {/* Recent Reports */}
      <div className="card">
        <div className="px-5 py-4 border-b border-neutral-100 dark:border-dark-border">
          <h2 className="section-title">Recent Reports</h2>
        </div>
        {loading ? (
          <div className="p-5 text-center text-sm text-neutral-500">Loading reports list...</div>
        ) : reports.length === 0 ? (
          <div className="p-8 text-center text-sm text-neutral-500">No reports generated yet</div>
        ) : (
          <div className="divide-y divide-neutral-50 dark:divide-dark-border/50">
            {reports.map((r, i) => (
              <div key={r.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-neutral-50 dark:hover:bg-dark-border/30 transition-colors">
                <div className="w-9 h-9 bg-primary-50 dark:bg-primary-900/20 rounded-xl flex items-center justify-center flex-shrink-0">
                  <FileBarChart2 className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-neutral-900 dark:text-white">{r.type}</p>
                  <p className="text-xs text-neutral-500 mt-0.5">{r.date} • {r.size}</p>
                </div>
                <span className={clsx('badge', r.status === 'ready' ? 'badge-success' : 'badge-neutral')}>
                  {r.status}
                </span>
                <button
                  onClick={() => handleDownload(r.id, r.filename)}
                  className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-dark-border text-neutral-500 transition-colors"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// Extension to support String.prototype.title
String.prototype.title = function() {
  return this.split(' ').map(w => w.charAt(0).toUpperCase() + w.substring(1)).join(' ');
}
