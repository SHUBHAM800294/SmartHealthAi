import React from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Building2 } from 'lucide-react'

export default function HealthCenterDetails() {
  const { id }   = useParams()
  const navigate = useNavigate()
  return (
    <div className="max-w-3xl space-y-6">
      <button onClick={() => navigate(-1)} className="btn-ghost btn-sm"><ArrowLeft className="w-4 h-4" /> Back</button>
      <div className="card p-6 text-center py-12">
        <Building2 className="w-12 h-12 text-primary-400 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-neutral-700 dark:text-neutral-300">Health Centre: {id}</h2>
        <p className="text-sm text-neutral-500">Full details, resources, performance metrics</p>
      </div>
    </div>
  )
}
