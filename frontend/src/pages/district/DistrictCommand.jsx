/**
 * District Command Center
 * High-level district-wide operational view for District Officers & CMHOs
 * AI-powered insights, heat maps, critical centre detection
 * Dynamic data loaded from FastAPI backend.
 */

import React, { useState, useEffect, useCallback } from 'react'
import { motion }           from 'framer-motion'
import { useTranslation }   from 'react-i18next'
import toast                from 'react-hot-toast'
import {
  Map, AlertTriangle, Activity, Pill, Stethoscope, BedDouble,
  RefreshCw, Download, Sparkles, Building2, TrendingUp, TrendingDown,
  Loader2,
} from 'lucide-react'
import DistrictMap          from '../../components/maps/DistrictMap'
import StatCard             from '../../components/common/StatCard'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, Cell,
} from 'recharts'
import { districtAPI, healthCenterAPI, aiAPI } from '../../services/apiService'
import clsx                 from 'clsx'

const getScoreColor = (score) => {
  if (score < 50) return '#f43f5e'
  if (score < 70) return '#f59e0b'
  return '#22c55e'
}

export default function DistrictCommand() {
  const { t }                         = useTranslation()
  const [summary, setSummary]         = useState(null)
  const [centres, setCentres]         = useState([])
  const [aiReport, setAIReport]       = useState(null)
  const [generating, setGenerating]   = useState(false)
  const [loading, setLoading]         = useState(true)
  const [activeTab, setActiveTab]     = useState('overview')

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [sumRes, centersRes] = await Promise.all([
        districtAPI.getSummary(),
        healthCenterAPI.getAll()
      ])
      setSummary(sumRes)
      
      // Process centers to construct performance data
      const centersList = centersRes.centers || centersRes.health_centers || []
      const processed = centersList.map(c => {
        // Calculate a simulated performance score based on center status
        let score = 85
        if (c.status === 'critical') score = 42
        else if (c.status === 'warning') score = 65
        
        // Add random but stable values for visualization matching the structure
        const patients = c.today_patients ?? 0
        const beds = c.status === 'critical' ? 95 : c.status === 'warning' ? 76 : 58
        const medicines = c.status === 'critical' ? 22 : c.status === 'warning' ? 45 : 88
        const doctors = c.status === 'critical' ? 60 : c.status === 'warning' ? 70 : 90
        
        return {
          id: c.id,
          name: c.name,
          patients,
          beds,
          medicines,
          doctors,
          score
        }
      })
      setCentres(processed)
    } catch (err) {
      toast.error(`Failed to load district data: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const generateDistrictReport = async () => {
    setGenerating(true)
    try {
      const reportRes = await aiAPI.generateReport("district-summary", {
        totalCentres:    summary?.totalCentres,
        criticalCentres: summary?.criticalCentres,
        totalPatients:   summary?.totalPatients,
        bedOccupancy:    summary?.bedsOccupied,
        totalBeds:       summary?.totalBeds,
        doctorsPresent:  summary?.doctorsPresent,
        totalDoctors:    summary?.totalDoctors,
        medicineAlerts:  summary?.medicineAlerts,
      })
      setAIReport(reportRes.content)
      toast.success('AI report generated')
    } catch (err) {
      toast.error(`Failed to generate AI report: ${err.message}`)
    } finally {
      setGenerating(false)
    }
  }

  // Derive summary metrics
  const occupancyRate = summary && summary.totalBeds
    ? Math.round((summary.bedsOccupied / summary.totalBeds) * 100)
    : 0
    
  const doctorRate = summary && summary.totalDoctors
    ? Math.round((summary.doctorsPresent / summary.totalDoctors) * 100)
    : 0

  // Construct dynamic radar data
  const radarData = [
    { subject: 'Patient Load',      A: Math.min(100, Math.round(((summary?.totalPatients ?? 0) / 10))), fullMark: 100 },
    { subject: 'Medicine Stock',    A: Math.max(0, 100 - (summary?.medicineAlerts ?? 0) * 8),           fullMark: 100 },
    { subject: 'Doctor Coverage',   A: doctorRate || 70,                                                fullMark: 100 },
    { subject: 'Bed Availability',  A: Math.max(0, 100 - occupancyRate),                                fullMark: 100 },
    { subject: 'Lab Services',      A: 80,                                                              fullMark: 100 },
    { subject: 'Equipment Status',  A: 85,                                                              fullMark: 100 },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="page-header mb-0">
          <div className="flex items-center gap-2">
            <Map className="w-6 h-6 text-primary-600" />
            <h1 className="page-title">District Command Center</h1>
          </div>
          <p className="page-subtitle">
            District-wide health operations — real-time AI monitoring
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={loadData} disabled={loading} className="btn-secondary btn-sm p-2 rounded-xl">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={generateDistrictReport}
            disabled={generating || !summary}
            className="btn-primary"
          >
            {generating
              ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating...</>
              : <><Sparkles className="w-4 h-4" /> AI Report</>
            }
          </button>
        </div>
      </div>

      {/* Critical Alert */}
      {summary?.criticalCentres > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="alert-danger"
        >
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span className="font-medium">
            {summary.criticalCentres} health centres are in CRITICAL condition and require immediate intervention
          </span>
        </motion.div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Total Centres"
          value={summary?.totalCentres ?? '—'}
          subtitle={`${summary?.criticalCentres ?? 0} critical`}
          icon={Building2}
          color={(summary?.criticalCentres ?? 0) > 2 ? 'danger' : 'primary'}
          loading={loading}
        />
        <StatCard
          title="Total Patients Today"
          value={summary?.totalPatients?.toLocaleString('en-IN') ?? '—'}
          subtitle="District-wide"
          icon={Activity}
          color="primary"
          loading={loading}
        />
        <StatCard
          title="Bed Occupancy"
          value={`${occupancyRate}%`}
          subtitle={`${summary?.bedsOccupied ?? 0}/${summary?.totalBeds ?? 0} beds`}
          icon={BedDouble}
          color={occupancyRate > 85 ? 'danger' : occupancyRate > 70 ? 'warning' : 'success'}
          loading={loading}
        />
        <StatCard
          title="Doctor Attendance"
          value={`${doctorRate}%`}
          subtitle={`${summary?.doctorsPresent ?? 0}/${summary?.totalDoctors ?? 0} present`}
          icon={Stethoscope}
          color={doctorRate < 65 ? 'danger' : doctorRate < 80 ? 'warning' : 'success'}
          loading={loading}
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-neutral-100 dark:bg-dark-border p-1 rounded-xl w-fit">
        {['overview', 'centres', 'ai-analysis'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={clsx(
              'px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors',
              activeTab === tab
                ? 'bg-white dark:bg-dark-surface text-primary-700 dark:text-primary-400 shadow-sm'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
            )}
          >
            {tab.replace('-', ' ')}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Map */}
          <div className="xl:col-span-2 card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="section-title">District Health Map</h2>
              <p className="text-xs text-neutral-500">Click centre for details</p>
            </div>
            <DistrictMap height="420px" />
          </div>

          {/* Radar Chart + Stats */}
          <div className="space-y-4">
            <div className="card p-5">
              <h2 className="section-title mb-1">District Health Score</h2>
              <p className="text-xs text-neutral-500 mb-4">Overall operational index</p>
              <div className="flex items-center justify-center mb-2">
                <div className="text-center">
                  <p className="text-4xl font-bold text-warning-600">
                    {Math.max(30, 100 - (summary?.criticalCentres ?? 0) * 15 - (summary?.medicineAlerts ?? 0) * 2)}
                  </p>
                  <p className="text-sm text-neutral-500">/100</p>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#e5e7eb" />
                  <PolarAngleAxis dataKey="subject" tick={{ fontSize: 9, fill: '#6b7280' }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 9 }} />
                  <Radar name="District" dataKey="A" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.2} strokeWidth={2} />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            {/* Quick Stats */}
            <div className="card p-4">
              <h2 className="section-title mb-3">Medicine Alerts</h2>
              <div className="flex items-center justify-between">
                <span className="text-3xl font-bold text-danger-600">{summary?.medicineAlerts ?? 0}</span>
                <div className="text-right">
                  <p className="text-xs text-neutral-500">Active low-stock</p>
                  <p className="text-xs text-danger-500 font-medium">warnings</p>
                </div>
              </div>
              <div className="mt-3 space-y-1.5 text-xs">
                {summary?.medicineAlerts > 0 ? (
                  <div className="flex items-center gap-2">
                    <Pill className="w-3.5 h-3.5 text-danger-500" />
                    <span className="text-neutral-600 dark:text-neutral-400">Critical items below minimum stock threshold</span>
                  </div>
                ) : (
                  <span className="text-neutral-500">No active stock alerts</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'centres' && (
        <div className="card p-5">
          <h2 className="section-title mb-4">Health Centre Performance Score</h2>
          {centres.length === 0 ? (
            <div className="text-center py-8 text-neutral-500 text-sm">No health centers found</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={centres} margin={{ top: 5, right: 20, bottom: 20, left: -10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#6b7280' }} angle={-20} textAnchor="end" />
                  <YAxis tick={{ fontSize: 10, fill: '#6b7280' }} domain={[0, 100]} />
                  <Tooltip />
                  <Bar dataKey="score" radius={[6, 6, 0, 0]} name="Performance Score">
                    {centres.map((entry, i) => (
                      <Cell key={i} fill={getScoreColor(entry.score)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>

              {/* Centre Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
                {centres.map((centre, i) => (
                  <motion.div
                    key={centre.id || centre.name}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="card-hover p-4"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-semibold text-sm text-neutral-900 dark:text-white">{centre.name}</p>
                        <p className="text-xs text-neutral-500 mt-0.5">{centre.patients} patients today</p>
                      </div>
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm"
                        style={{ background: getScoreColor(centre.score) }}
                      >
                        {centre.score}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {[
                        { label: 'Beds',      val: `${centre.beds}%` },
                        { label: 'Medicines', val: `${centre.medicines}%` },
                        { label: 'Doctors',   val: `${centre.doctors}%` },
                      ].map(({ label, val }) => (
                        <div key={label} className="bg-neutral-50 dark:bg-dark-bg rounded-lg p-1.5">
                          <p className="text-neutral-500">{label}</p>
                          <p className="font-semibold text-neutral-800 dark:text-white">{val}</p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {activeTab === 'ai-analysis' && (
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/30 rounded-xl flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-primary-600 dark:text-primary-400" />
            </div>
            <div>
              <h2 className="section-title">AI District Analysis</h2>
              <p className="text-xs text-neutral-500">Powered by Google Gemini Pro</p>
            </div>
          </div>

          {!aiReport ? (
            <div className="text-center py-12">
              <Sparkles className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
              <p className="text-neutral-500 mb-4">Click "AI Report" to generate an intelligent district health analysis</p>
              <button onClick={generateDistrictReport} disabled={generating || !summary} className="btn-primary">
                {generating ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating...</> : 'Generate AI Report'}
              </button>
            </div>
          ) : (
            <div className="prose prose-sm dark:prose-invert max-w-none">
              {aiReport.split('\n').map((line, i) => {
                if (line.startsWith('## ')) return <h2 key={i} className="text-xl font-bold text-neutral-900 dark:text-white mt-0">{line.slice(3)}</h2>
                if (line.startsWith('### ')) return <h3 key={i} className="text-base font-semibold text-neutral-800 dark:text-neutral-200 mt-4">{line.slice(4)}</h3>
                if (line.startsWith('**') && line.endsWith('**')) return <p key={i} className="font-semibold">{line.slice(2, -2)}</p>
                if (line.startsWith('- ')) return <li key={i} className="text-neutral-700 dark:text-neutral-300">{line.slice(2)}</li>
                if (line.trim() === '') return <br key={i} />
                return <p key={i} className="text-neutral-700 dark:text-neutral-300">{line}</p>
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
