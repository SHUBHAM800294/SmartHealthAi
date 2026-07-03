/**
 * Dashboard — Smart Health Command Center
 * All data fetched from the real FastAPI backend. No mock data.
 */

import React, { useEffect, useState, useCallback } from 'react'
import { useTranslation }   from 'react-i18next'
import { motion }           from 'framer-motion'
import { useNavigate }      from 'react-router-dom'
import {
  Users, Pill, BedDouble, Stethoscope, AlertTriangle,
  RefreshCw, Clock, MapPin, Activity,
} from 'lucide-react'
import StatCard             from '../../components/common/StatCard'
import AIWidget             from '../../components/ai/AIWidget'
import PatientTrendChart    from '../../components/charts/PatientTrendChart'
import BedOccupancyChart    from '../../components/charts/BedOccupancyChart'
import MedicineStatusChart  from '../../components/charts/MedicineStatusChart'
import DistrictMap          from '../../components/maps/DistrictMap'
import AlertFeed            from '../../components/alerts/AlertFeed'
import ActivityFeed         from './ActivityFeed'
import AIInsightsPanel      from './AIInsightsPanel'
import { useAuth }          from '../../context/AuthContext'
import { useAlerts }        from '../../context/AlertContext'
import { dashboardAPI, aiAPI } from '../../services/apiService'
import toast                from 'react-hot-toast'

export default function Dashboard() {
  const { t }                         = useTranslation()
  const { profile }                   = useAuth()
  const { criticalCount }             = useAlerts()
  const navigate                      = useNavigate()

  const [summary,     setSummary]     = useState(null)
  const [chartData,   setChartData]   = useState(null)
  const [activities,  setActivities]  = useState([])
  const [aiInsights,  setAIInsights]  = useState(null)
  const [loading,     setLoading]     = useState(true)
  const [refreshing,  setRefreshing]  = useState(false)
  const [lastRefresh, setLastRefresh] = useState(new Date())

  // -------------------------------------------------------
  // Fetch all dashboard data from backend
  // -------------------------------------------------------
  const fetchAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const centerId = profile?.isDistrictOfficer ? undefined : profile?.healthCenterId

      const [summaryRes, statsRes, actRes] = await Promise.all([
        dashboardAPI.getSummary(centerId),
        dashboardAPI.getStats(centerId),
        dashboardAPI.getActivities(20),
      ])

      setSummary(summaryRes)
      setChartData(statsRes)
      setActivities(actRes.activities || [])
      setLastRefresh(new Date())
    } catch (err) {
      if (!silent) toast.error(`Dashboard error: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }, [profile?.healthCenterId, profile?.isDistrictOfficer])

  // Fetch AI insights separately (slower, non-blocking)
  const fetchInsights = useCallback(async () => {
    try {
      const data = await aiAPI.getInsights(
        profile?.isDistrictOfficer ? undefined : profile?.healthCenterId,
      )
      setAIInsights(data)
    } catch {
      // Non-critical — insights panel shows empty state
    }
  }, [profile?.healthCenterId, profile?.isDistrictOfficer])

  useEffect(() => {
    fetchAll()
    fetchInsights()
  }, [fetchAll, fetchInsights])

  // Auto-refresh every 5 minutes
  useEffect(() => {
    const id = setInterval(() => fetchAll(/* silent= */ true), 5 * 60 * 1000)
    return () => clearInterval(id)
  }, [fetchAll])

  const handleRefresh = async () => {
    setRefreshing(true)
    await fetchAll()
    await fetchInsights()
    setRefreshing(false)
    toast.success('Dashboard refreshed')
  }

  // Derived values
  const bedPct    = summary ? Math.round(((summary.total_beds - summary.available_beds) / (summary.total_beds || 1)) * 100) : 0
  const doctorPct = summary ? Math.round((summary.doctor_attendance / (summary.total_doctors || 1)) * 100) : 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="page-header mb-0">
          <h1 className="page-title">{t('dashboard.title')}</h1>
          <div className="flex items-center gap-2 mt-1">
            <MapPin className="w-3.5 h-3.5 text-neutral-400" />
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              {profile?.district || 'District Health Overview'} •{' '}
              {new Date().toLocaleDateString('en-IN', {
                weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
              })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
            <Clock className="w-3.5 h-3.5" />
            {lastRefresh.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
          <button
            onClick={handleRefresh}
            disabled={refreshing || loading}
            className="btn-secondary btn-sm"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Critical alert banner */}
      {criticalCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="alert-danger flex items-center justify-between"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span className="font-medium">
              {criticalCount} critical alert{criticalCount !== 1 ? 's' : ''} require immediate attention
            </span>
          </div>
          <button
            onClick={() => navigate('/district')}
            className="text-xs font-semibold underline hover:no-underline"
          >
            View All
          </button>
        </motion.div>
      )}

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title={t('dashboard.todayPatients')}
          value={summary?.today_patients}
          subtitle={summary?.today_patients != null ? `vs ${summary.yesterday_patients ?? '—'} yesterday` : undefined}
          icon={Users}
          color="primary"
          loading={loading}
          onClick={() => navigate('/patients')}
        />
        <StatCard
          title={t('dashboard.medicineAlerts')}
          value={summary?.medicine_alerts}
          subtitle="Low stock warnings"
          icon={Pill}
          color="warning"
          loading={loading}
          onClick={() => navigate('/medicines')}
        />
        <StatCard
          title={t('dashboard.availableBeds')}
          value={summary ? `${summary.available_beds}/${summary.total_beds}` : '—'}
          subtitle={summary ? `${bedPct}% occupied` : undefined}
          icon={BedDouble}
          color={bedPct > 90 ? 'danger' : bedPct > 75 ? 'warning' : 'success'}
          loading={loading}
          onClick={() => navigate('/beds')}
        />
        <StatCard
          title={t('dashboard.doctorAttendance')}
          value={summary ? `${summary.doctor_attendance}/${summary.total_doctors}` : '—'}
          subtitle={summary ? `${doctorPct}% present` : undefined}
          icon={Stethoscope}
          color={doctorPct < 60 ? 'danger' : doctorPct < 75 ? 'warning' : 'success'}
          loading={loading}
          onClick={() => navigate('/doctors')}
        />
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left — charts + map */}
        <div className="xl:col-span-2 space-y-6">
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="section-title">{t('dashboard.patientTrend')}</h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Last 7 days — all health centres
                </p>
              </div>
              <Activity className="w-5 h-5 text-primary-500" />
            </div>
            <PatientTrendChart data={chartData?.patient_trend} loading={loading} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="card p-5">
              <h2 className="section-title mb-4">{t('dashboard.bedOccupancy')}</h2>
              <BedOccupancyChart data={chartData?.bed_occupancy} loading={loading} />
            </div>
            <div className="card p-5">
              <h2 className="section-title mb-4">{t('dashboard.medicineStatus')}</h2>
              <MedicineStatusChart data={chartData?.medicine_status} loading={loading} />
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="section-title">{t('dashboard.districtMap')}</h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Live health centre status
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs text-neutral-500">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 bg-success-500 rounded-full" /> Normal
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 bg-warning-500 rounded-full" /> Warning
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 bg-danger-500 rounded-full" /> Critical
                </span>
              </div>
            </div>
            <DistrictMap height="300px" />
          </div>
        </div>

        {/* Right — AI + alerts + activity */}
        <div className="space-y-6">
          <AIInsightsPanel insights={aiInsights} />
          <AlertFeed />
          <ActivityFeed activities={activities} loading={loading} />
        </div>
      </div>

      {/* Floating AI chat */}
      <div className="fixed bottom-6 right-6 z-40">
        <AIWidget />
      </div>
    </div>
  )
}
