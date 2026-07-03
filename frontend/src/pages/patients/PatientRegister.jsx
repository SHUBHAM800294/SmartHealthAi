import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm }     from 'react-hook-form'
import { ArrowLeft, UserPlus, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { patientAPI } from '../../services/apiService'

export default function PatientRegister() {
  const navigate = useNavigate()
  const { register, handleSubmit, formState: { errors } } = useForm()
  const [loading, setLoading] = useState(false)

  const onSubmit = async (data) => {
    setLoading(true)
    try {
      await patientAPI.create(data)
      toast.success('Patient registered successfully!')
      navigate('/patients')
    } catch (err) {
      toast.error(`Registration failed: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <button onClick={() => navigate(-1)} className="btn-ghost btn-sm">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="page-header mb-0">
        <h1 className="page-title">Register New Patient</h1>
        <p className="page-subtitle">Enter patient details for registration</p>
      </div>

      <div className="card p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="label">Full Name *</label>
              <input className={`input ${errors.name ? 'input-error' : ''}`}
                placeholder="Patient full name"
                {...register('name', { required: 'Full Name is required' })} />
              {errors.name && <p className="text-xs text-danger-600 mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="label">Age *</label>
              <input type="number" className={`input ${errors.age ? 'input-error' : ''}`} placeholder="Age" {...register('age', { required: 'Age is required', min: { value: 0, message: 'Invalid age' }, max: { value: 120, message: 'Invalid age' } })} />
              {errors.age && <p className="text-xs text-danger-600 mt-1">{errors.age.message}</p>}
            </div>
            <div>
              <label className="label">Gender *</label>
              <select className={`input ${errors.gender ? 'input-error' : ''}`} {...register('gender', { required: 'Gender is required' })}>
                <option value="">Select</option>
                <option value="M">Male</option>
                <option value="F">Female</option>
                <option value="O">Other</option>
              </select>
              {errors.gender && <p className="text-xs text-danger-600 mt-1">{errors.gender.message}</p>}
            </div>
            <div>
              <label className="label">Phone</label>
              <input type="tel" className="input" placeholder="10-digit mobile" {...register('phone')} />
            </div>
            <div>
              <label className="label">Blood Group</label>
              <select className="input" {...register('blood_group')}>
                <option value="">Unknown</option>
                {['A+','A-','B+','B-','AB+','AB-','O+','O-'].map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Aadhaar Card (Optional)</label>
              <input className="input" placeholder="12-digit Aadhaar number" {...register('aadhaar')} />
            </div>
            <div>
              <label className="label">Emergency Contact *</label>
              <input className={`input ${errors.emergency_contact ? 'input-error' : ''}`} placeholder="Contact name & phone" {...register('emergency_contact', { required: 'Emergency contact is required' })} />
              {errors.emergency_contact && <p className="text-xs text-danger-600 mt-1">{errors.emergency_contact.message}</p>}
            </div>
            <div className="md:col-span-2">
              <label className="label">Address</label>
              <textarea className="input" rows={2} placeholder="Patient address" {...register('address')} />
            </div>
            <div className="md:col-span-2">
              <label className="label">Medical History</label>
              <textarea className="input" rows={2} placeholder="Past medical conditions, surgeries, chronic diseases" {...register('medical_history')} />
            </div>
            <div className="md:col-span-2">
              <label className="label">Allergies</label>
              <textarea className="input" rows={2} placeholder="Food or drug allergies" {...register('allergies')} />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => navigate(-1)} disabled={loading} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Registering...</>
              ) : (
                <><UserPlus className="w-4 h-4" /> Register Patient</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
