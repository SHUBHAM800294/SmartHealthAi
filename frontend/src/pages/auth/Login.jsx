/**
 * Login Page — Firebase Auth only. No demo mode.
 */

import React, { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useForm }        from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import toast              from 'react-hot-toast'
import { Eye, EyeOff, LogIn, Loader2 } from 'lucide-react'
import { loginUser, loginWithGoogle } from '../../services/authService'

export default function Login() {
  const { t }      = useTranslation()
  const navigate   = useNavigate()
  const location   = useLocation()
  const from       = location.state?.from?.pathname || '/dashboard'

  const [showPass,   setShowPass]   = useState(false)
  const [loading,    setLoading]    = useState(false)
  const [googleLoad, setGoogleLoad] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm()

  const onSubmit = async ({ email, password }) => {
    setLoading(true)
    try {
      await loginUser(email, password)
      toast.success('Welcome back!')
      navigate(from, { replace: true })
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleGoogle = async () => {
    setGoogleLoad(true)
    try {
      await loginWithGoogle()
      toast.success('Signed in with Google!')
      navigate(from, { replace: true })
    } catch (err) {
      toast.error(err.message)
    } finally {
      setGoogleLoad(false)
    }
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">{t('auth.loginTitle')}</h1>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">{t('auth.loginSubtitle')}</p>
      </div>

      {/* Google Sign-In */}
      <button
        type="button"
        onClick={handleGoogle}
        disabled={googleLoad || loading}
        className="w-full flex items-center justify-center gap-3 px-4 py-2.5 rounded-xl
                   border-2 border-neutral-200 dark:border-dark-border bg-white dark:bg-dark-surface
                   text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-dark-border
                   transition-colors mb-6 font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {googleLoad ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
        )}
        {t('auth.signInGoogle')}
      </button>

      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1 h-px bg-neutral-200 dark:bg-dark-border" />
        <span className="text-xs text-neutral-400">or sign in with email</span>
        <div className="flex-1 h-px bg-neutral-200 dark:bg-dark-border" />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="label">{t('auth.email')}</label>
          <input
            type="email"
            autoComplete="email"
            className={`input ${errors.email ? 'input-error' : ''}`}
            placeholder="admin@district.health.gov.in"
            {...register('email', {
              required: 'Email is required',
              pattern: { value: /\S+@\S+\.\S+/, message: 'Invalid email address' },
            })}
          />
          {errors.email && <p className="text-xs text-danger-600 mt-1">{errors.email.message}</p>}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="label mb-0">{t('auth.password')}</label>
            <Link to="/forgot-password" className="text-xs text-primary-600 dark:text-primary-400 hover:underline">
              {t('auth.forgotPassword')}?
            </Link>
          </div>
          <div className="relative">
            <input
              type={showPass ? 'text' : 'password'}
              autoComplete="current-password"
              className={`input pr-10 ${errors.password ? 'input-error' : ''}`}
              placeholder="••••••••"
              {...register('password', {
                required: 'Password is required',
                minLength: { value: 6, message: 'Min 6 characters' },
              })}
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {errors.password && <p className="text-xs text-danger-600 mt-1">{errors.password.message}</p>}
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full py-3">
          {loading
            ? <><Loader2 className="w-4 h-4 animate-spin" /> Signing in...</>
            : <><LogIn className="w-4 h-4" /> {t('auth.login')}</>}
        </button>
      </form>

      <p className="text-center text-sm text-neutral-600 dark:text-neutral-400 mt-6">
        {t('auth.noAccount')}{' '}
        <Link to="/register" className="text-primary-600 dark:text-primary-400 font-medium hover:underline">
          {t('auth.register')}
        </Link>
      </p>
    </div>
  )
}
