import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, User, Phone, Calendar, Activity, Pill, FileText, Loader2 } from 'lucide-react'
import { format } from 'date-fns'
import { patientAPI } from '../../services/apiService'
import toast from 'react-hot-toast'

export default function PatientDetails() {
  const { id }    = useParams()
  const navigate  = useNavigate()
  const [patient, setPatient] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchPatient = async () => {
      setLoading(true)
      try {
        const data = await patientAPI.getById(id)
        setPatient(data)
      } catch (err) {
        toast.error(`Error loading patient details: ${err.message}`)
      } finally {
        setLoading(false)
      }
    }
    fetchPatient()
  }, [id])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
      </div>
    )
  }

  if (!patient) {
    return (
      <div className="card p-6 text-center text-neutral-500">
        Patient record not found.
      </div>
    )
  }

  const bloodGroup = patient.blood_group || patient.bloodGroup || 'Unknown'
  const lastVisitDate = patient.last_visit || patient.lastVisit

  return (
    <div className="space-y-6 max-w-2xl">
      <button onClick={() => navigate(-1)} className="btn-ghost btn-sm">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="card p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 bg-primary-100 dark:bg-primary-900/30 rounded-2xl flex items-center justify-center">
            <User className="w-8 h-8 text-primary-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-neutral-900 dark:text-white">{patient.name}</h1>
            <p className="text-sm text-neutral-500">{patient.age}y • {patient.gender} • {bloodGroup}</p>
          </div>
          <span className="ml-auto badge-primary capitalize">{patient.status}</span>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          {[
            { label: 'Phone', value: patient.phone || '-' },
            { label: 'Address', value: patient.address || 'N/A' },
            { label: 'Diagnosis', value: patient.diagnosis || 'N/A' },
            { label: 'Last Visit', value: lastVisitDate ? format(new Date(lastVisitDate), 'dd MMM yyyy') : '-' },
            { label: 'Total Visits', value: patient.visits ?? 0 },
            { label: 'Blood Group', value: bloodGroup },
          ].map(({ label, value }) => (
            <div key={label} className="bg-neutral-50 dark:bg-dark-bg rounded-xl p-3">
              <p className="text-xs text-neutral-500 mb-1">{label}</p>
              <p className="font-medium text-neutral-800 dark:text-white">{value}</p>
            </div>
          ))}
        </div>

        {patient.medications?.length > 0 && (
          <div className="mt-4">
            <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2">Current Medications</p>
            <div className="flex flex-wrap gap-2">
              {patient.medications.map((med) => (
                <span key={med} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400 text-xs rounded-xl">
                  <Pill className="w-3 h-3" /> {med}
                </span>
              ))}
            </div>
          </div>
        )}

        {patient.notes && (
          <div className="mt-4 p-3 bg-warning-50 dark:bg-warning-900/20 rounded-xl">
            <p className="text-xs font-semibold text-warning-700 dark:text-warning-400 mb-1">Doctor's Notes</p>
            <p className="text-sm text-warning-800 dark:text-warning-300">{patient.notes}</p>
          </div>
        )}
      </div>
    </div>
  )
}

