import React, { useState } from 'react'
import { Link }           from 'react-router-dom'
import { useForm }        from 'react-hook-form'
import toast              from 'react-hot-toast'
import { Mail, Loader2, ArrowLeft, CheckCircle } from 'lucide-react'
import { resetPassword }  from '../../services/authService'

export default function ForgotPassword() {
  const [loading, setLoading] = useState(false)
  const [sent,    setSent]    = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm()

  const onSubmit = async ({ email }) => {
    setLoading(true)
    try {
      await resetPassword(email)
      setSent(true)
      toast.success('Reset email sent!')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Reset Password</h1>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
          Enter your email to receive a reset link
        </p>
      </div>

      {sent ? (
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-success-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-success-600" />
          </div>
          <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">Email Sent!</h3>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-6">
            Check your inbox for the password reset link.
          </p>
          <Link to="/login" className="btn-primary">Back to Login</Link>
        </div>
      ) : (
        <>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="label">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                <input
                  type="email"
                  className={`input pl-9 ${errors.email ? 'input-error' : ''}`}
                  placeholder="your@email.com"
                  {...register('email', {
                    required: 'Email is required',
                    pattern: { value: /\S+@\S+\.\S+/, message: 'Invalid email' },
                  })}
                />
              </div>
              {errors.email && <p className="text-xs text-danger-600 mt-1">{errors.email.message}</p>}
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending...</> : 'Send Reset Link'}
            </button>
          </form>
          <Link to="/login" className="flex items-center gap-2 justify-center mt-6 text-sm text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white">
            <ArrowLeft className="w-4 h-4" /> Back to Login
          </Link>
        </>
      )}
    </div>
  )
}
