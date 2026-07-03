import React from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Pill, Package, Calendar, TrendingUp } from 'lucide-react'
import { format } from 'date-fns'

export default function MedicineDetails() {
  const { id }   = useParams()
  const navigate = useNavigate()

  return (
    <div className="max-w-2xl space-y-6">
      <button onClick={() => navigate(-1)} className="btn-ghost btn-sm">
        <ArrowLeft className="w-4 h-4" /> Back to Medicines
      </button>
      <div className="card p-6 text-center py-12">
        <Pill className="w-12 h-12 text-primary-400 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-neutral-700 dark:text-neutral-300">Medicine ID: {id}</h2>
        <p className="text-sm text-neutral-500 mt-1">Detailed view with stock history coming soon</p>
      </div>
    </div>
  )
}
