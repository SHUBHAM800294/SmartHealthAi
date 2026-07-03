/**
 * Register Page — New user registration with role selection
 */

import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm }           from 'react-hook-form'
import { useTranslation }    from 'react-i18next'
import toast                 from 'react-hot-toast'
import { Eye, EyeOff, UserPlus, Loader2 } from 'lucide-react'
import { registerUser, ROLES }  from '../../services/authService'
import { healthCenterAPI }      from '../../services/apiService'

const ROLE_OPTIONS = [
  { value: ROLES.DISTRICT_ADMIN,      label: 'District Administrator' },
  { value: ROLES.HEALTH_CENTRE_ADMIN, label: 'Health Centre Administrator' },
  { value: ROLES.DOCTOR,              label: 'Doctor' },
]

export default function Register() {
  const { t }    = useTranslation()
  const navigate = useNavigate()
  const [showPass,  setShowPass]  = useState(false)
  const [loading,   setLoading]   = useState(false)
  const [centers,   setCenters]   = useState([])

  const { register, handleSubmit, watch, formState: { errors } } = useForm()
  const password = watch('password')
  const selectedRole = watch('role')
  const showCenterSelect = selectedRole === 'health_centre_admin' || selectedRole === 'doctor'

  useEffect(() => {
    const loadCenters = async () => {
      try {
        const res = await healthCenterAPI.getAll()
        setCenters(res.centers || res.health_centers || res || [])
      } catch (err) {
        console.error('Failed to load health centers:', err.message)
      }
    }
    loadCenters()
  }, [])

  const onSubmit = async ({ email, password, displayName, role, healthCenterId }) => {
    setLoading(true)
    try {
      await registerUser({ email, password, displayName, role, healthCenterId })
      toast.success('Account created! Please sign in.')
      navigate('/login')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">{t('auth.registerTitle')}</h1>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
          Create your Smart Health Command Center account
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Full Name */}
        <div>
          <label className="label">{t('auth.fullName')}</label>
          <input
            className={`input ${errors.displayName ? 'input-error' : ''}`}
            placeholder="Dr. Rajesh Kumar"
            {...register('displayName', {
              required: 'Full name is required',
              minLength: { value: 2, message: 'Min 2 characters' },
            })}
          />
          {errors.displayName && <p className="text-xs text-danger-600 mt-1">{errors.displayName.message}</p>}
        </div>

        {/* Email */}
        <div>
          <label className="label">{t('auth.email')}</label>
          <input
            type="email"
            autoComplete="email"
            className={`input ${errors.email ? 'input-error' : ''}`}
            placeholder="name@district.gov.in"
            {...register('email', {
              required: 'Email is required',
              pattern: { value: /\S+@\S+\.\S+/, message: 'Invalid email' },
            })}
          />
          {errors.email && <p className="text-xs text-danger-600 mt-1">{errors.email.message}</p>}
        </div>

        {/* Role */}
        <div>
          <label className="label">{t('auth.role')}</label>
          <select
            className={`input ${errors.role ? 'input-error' : ''}`}
            {...register('role', { required: 'Please select a role' })}
          >
            <option value="">Select your role</option>
            {ROLE_OPTIONS.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
          {errors.role && <p className="text-xs text-danger-600 mt-1">{errors.role.message}</p>}
        </div>

        {/* Health Center Selection */}
        {showCenterSelect && (
          <div>
            <label className="label">Health Centre *</label>
            <select
              className={`input ${errors.healthCenterId ? 'input-error' : ''}`}
              {...register('healthCenterId', { required: 'Please select a health centre' })}
            >
              <option value="">Select health centre</option>
              {centers.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            {errors.healthCenterId && <p className="text-xs text-danger-600 mt-1">{errors.healthCenterId.message}</p>}
          </div>
        )}

        {/* Password */}
        <div>
          <label className="label">{t('auth.password')}</label>
          <div className="relative">
            <input
              type={showPass ? 'text' : 'password'}
              autoComplete="new-password"
              className={`input pr-10 ${errors.password ? 'input-error' : ''}`}
              placeholder="Min 6 characters"
              {...register('password', {
                required: 'Password is required',
                minLength: { value: 6, message: 'Min 6 characters' },
              })}
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {errors.password && <p className="text-xs text-danger-600 mt-1">{errors.password.message}</p>}
        </div>

        {/* Confirm Password */}
        <div>
          <label className="label">{t('auth.confirmPassword')}</label>
          <input
            type={showPass ? 'text' : 'password'}
            autoComplete="new-password"
            className={`input ${errors.confirmPassword ? 'input-error' : ''}`}
            placeholder="Repeat your password"
            {...register('confirmPassword', {
              required: 'Please confirm password',
              validate: (v) => v === password || 'Passwords do not match',
            })}
          />
          {errors.confirmPassword && <p className="text-xs text-danger-600 mt-1">{errors.confirmPassword.message}</p>}
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full py-3">
          {loading ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Creating account...</>
          ) : (
            <><UserPlus className="w-4 h-4" /> Create Account</>
          )}
        </button>
      </form>

      <p className="text-center text-sm text-neutral-600 dark:text-neutral-400 mt-6">
        {t('auth.hasAccount')}{' '}
        <Link to="/login" className="text-primary-600 dark:text-primary-400 font-medium hover:underline">
          {t('auth.login')}
        </Link>
      </p>
    </div>
  )
}
