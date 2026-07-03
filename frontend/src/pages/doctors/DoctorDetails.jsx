import React from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Stethoscope } from 'lucide-react'

export default function DoctorDetails() {
  const { id }   = useParams()
  const navigate = useNavigate()
  return (
    <div className="max-w-2xl space-y-6">
      <button onClick={() => navigate(-1)} className="btn-ghost btn-sm"><ArrowLeft className="w-4 h-4" /> Back</button>
      <div className="card p-6 text-center py-12">
        <Stethoscope className="w-12 h-12 text-primary-400 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-neutral-700 dark:text-neutral-300">Doctor ID: {id}</h2>
        <p className="text-sm text-neutral-500">Detailed profile, attendance history, leave calendar</p>
      </div>
    </div>
  )
}
