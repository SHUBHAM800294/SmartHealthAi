/**
 * District Map — loads real health centre data from Firestore via backend.
 * Falls back to empty state if data is unavailable.
 */

import React, { useState, useEffect } from 'react'
import { MapContainer, TileLayer, CircleMarker, Popup, ZoomControl } from 'react-leaflet'
import { useNavigate }     from 'react-router-dom'
import { healthCenterAPI } from '../../services/apiService'
import clsx                from 'clsx'

const STATUS_COLORS = {
  normal:   { fill: '#22c55e', stroke: '#16a34a' },
  warning:  { fill: '#f59e0b', stroke: '#d97706' },
  critical: { fill: '#f43f5e', stroke: '#e11d48' },
}

export default function DistrictMap({ height = '350px' }) {
  const navigate                   = useNavigate()
  const [centres, setCentres]      = useState([])
  const [loading, setLoading]      = useState(true)

  useEffect(() => {
    healthCenterAPI
      .getAll()
      .then((res) => setCentres(res.centers || res.health_centers || []))
      .catch(() => setCentres([]))
      .finally(() => setLoading(false))
  }, [])

  // Default map centre — middle of India
  const mapCenter = [22.5, 80.5]

  const critical = centres.filter((c) => c.status === 'critical').length

  return (
    <div className="relative rounded-2xl overflow-hidden" style={{ height }}>
      {loading && (
        <div className="absolute inset-0 bg-neutral-100 dark:bg-dark-bg rounded-2xl flex items-center justify-center z-10">
          <p className="text-sm text-neutral-500">Loading map data...</p>
        </div>
      )}

      <MapContainer center={mapCenter} zoom={5} style={{ height: '100%', width: '100%' }} zoomControl={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ZoomControl position="bottomright" />

        {centres.map((centre) => {
          if (!centre.lat || !centre.lng) return null
          const cfg    = STATUS_COLORS[centre.status] || STATUS_COLORS.normal
          const radius = centre.type === 'CHC' ? 12 : 9

          return (
            <CircleMarker
              key={centre.id}
              center={[centre.lat, centre.lng]}
              radius={radius}
              pathOptions={{
                fillColor:   cfg.fill,
                fillOpacity: 0.85,
                color:       cfg.stroke,
                weight:      2,
              }}
              eventHandlers={{ click: () => navigate(`/health-centers/${centre.id}`) }}
            >
              <Popup>
                <div className="min-w-[200px]">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-sm text-neutral-900">{centre.name}</h3>
                    <span className={clsx(
                      'text-xs px-2 py-0.5 rounded-full font-medium',
                      centre.status === 'normal'   && 'bg-success-100 text-success-700',
                      centre.status === 'warning'  && 'bg-warning-100 text-warning-700',
                      centre.status === 'critical' && 'bg-danger-100  text-danger-700',
                    )}>
                      {centre.status || 'Unknown'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-xs">
                    {[
                      ['Type',     centre.type],
                      ['Patients', centre.today_patients ?? '—'],
                      ['Beds',     centre.beds_summary ?? '—'],
                      ['District', centre.district ?? '—'],
                    ].map(([label, value]) => (
                      <div key={label} className="bg-neutral-50 rounded-lg p-1.5">
                        <p className="text-neutral-500">{label}</p>
                        <p className="font-semibold text-neutral-800">{value}</p>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={() => navigate(`/health-centers/${centre.id}`)}
                    className="mt-2 w-full text-xs text-center text-primary-600 font-medium hover:underline"
                  >
                    View Details →
                  </button>
                </div>
              </Popup>
            </CircleMarker>
          )
        })}
      </MapContainer>

      {/* Overlay stats */}
      <div className="absolute top-3 left-3 z-[400] flex flex-col gap-1.5">
        {!loading && (
          <div className="glass rounded-xl px-3 py-2 shadow-card">
            <p className="text-xs font-semibold text-neutral-700">{centres.length} Health Centres</p>
            <p className="text-xs text-neutral-500">
              {centres.filter((c) => c.type === 'PHC').length} PHC •{' '}
              {centres.filter((c) => c.type === 'CHC').length} CHC
            </p>
          </div>
        )}
        {critical > 0 && (
          <div className="bg-danger-500 rounded-xl px-3 py-2 shadow-card">
            <p className="text-xs font-semibold text-white">⚠ {critical} Critical</p>
          </div>
        )}
      </div>
    </div>
  )
}
