import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm }     from 'react-hook-form'
import { ArrowLeft, UserPlus } from 'lucide-react'
import toast from 'react-hot-toast'

export default function PatientRegister() {
  const navigate = useNavigate()
  const { register, handleSubmit, formState: { errors } } = useForm()

  const onSubmit = (data) => {
    console.log('Registering patient:', data)
    toast.success('Patient registered successfully!')
    navigate('/patients')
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
                {...register('name', { required: 'Required' })} />
            </div>
            <div>
              <label className="label">Age *</label>
              <input type="number" className="input" placeholder="Age" {...register('age', { required: true, min: 0, max: 120 })} />
            </div>
            <div>
              <label className="label">Gender *</label>
              <select className="input" {...register('gender', { required: true })}>
                <option value="">Select</option>
                <option value="M">Male</option>
                <option value="F">Female</option>
                <option value="O">Other</option>
              </select>
            </div>
            <div>
              <label className="label">Phone</label>
              <input type="tel" className="input" placeholder="10-digit mobile" {...register('phone')} />
            </div>
            <div>
              <label className="label">Blood Group</label>
              <select className="input" {...register('bloodGroup')}>
                <option value="">Unknown</option>
                {['A+','A-','B+','B-','AB+','AB-','O+','O-'].map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="label">Address</label>
              <textarea className="input" rows={2} placeholder="Patient address" {...register('address')} />
            </div>
            <div className="md:col-span-2">
              <label className="label">Chief Complaint / Diagnosis</label>
              <textarea className="input" rows={2} placeholder="Presenting complaint" {...register('diagnosis')} />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => navigate(-1)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" className="btn-primary flex-1">
              <UserPlus className="w-4 h-4" /> Register Patient
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
