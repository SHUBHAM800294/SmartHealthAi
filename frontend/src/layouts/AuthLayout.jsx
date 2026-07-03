/**
 * Auth Layout — Wraps login/register/forgot-password pages
 */

import React from 'react'
import { Outlet, Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import PageLoader from '../components/common/PageLoader'

export default function AuthLayout() {
  const { isAuthenticated, loading } = useAuth()

  if (loading)         return <PageLoader />
  if (isAuthenticated) return <Navigate to="/dashboard" replace />

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-primary-950 via-primary-900 to-primary-800">
      {/* Left Panel — Branding */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 relative overflow-hidden">
        {/* Background decorative circles */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary-700/30 rounded-full -translate-y-48 translate-x-48 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-primary-600/20 rounded-full translate-y-40 -translate-x-40 blur-3xl" />

        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y:  0  }}
          transition={{ duration: 0.6 }}
          className="flex items-center gap-3 relative z-10"
        >
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center">
            <svg className="w-6 h-6 text-primary-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </div>
          <div>
            <p className="text-white font-bold text-lg leading-none">Smart Health</p>
            <p className="text-primary-300 text-xs">Command Center</p>
          </div>
        </motion.div>

        {/* Hero Text */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x:   0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="relative z-10"
        >
          <h1 className="text-4xl font-bold text-white leading-tight mb-4">
            AI-Powered District<br />
            <span className="text-primary-300">Health Command Center</span>
          </h1>
          <p className="text-primary-200 text-lg mb-8 leading-relaxed">
            Monitor, predict, and act on healthcare operations across all PHCs and CHCs in your district — before problems arise.
          </p>

          {/* Features */}
          {[
            { icon: '🏥', text: 'Real-time PHC & CHC monitoring' },
            { icon: '🤖', text: 'Gemini AI decision support' },
            { icon: '💊', text: 'Medicine shortage prediction' },
            { icon: '📊', text: 'District health analytics' },
            { icon: '🌐', text: 'Multilingual support (7 languages)' },
          ].map((f, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x:   0 }}
              transition={{ delay: 0.4 + i * 0.1 }}
              className="flex items-center gap-3 mb-3"
            >
              <span className="text-xl">{f.icon}</span>
              <span className="text-primary-100 text-sm">{f.text}</span>
            </motion.div>
          ))}
        </motion.div>

        {/* Footer */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="text-primary-400 text-xs relative z-10"
        >
          Government of India Initiative • Build with AI: Code for Communities
        </motion.p>
      </div>

      {/* Right Panel — Auth Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 bg-neutral-50 dark:bg-dark-bg">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y:  0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </div>
            <span className="font-bold text-neutral-900 dark:text-white">Smart Health Command Center</span>
          </div>

          <Outlet />
        </motion.div>
      </div>
    </div>
  )
}
