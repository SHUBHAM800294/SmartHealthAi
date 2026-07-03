import React from 'react'
import { useNavigate } from 'react-router-dom'
import { motion }      from 'framer-motion'
import { Home, AlertTriangle } from 'lucide-react'

export default function NotFound() {
  const navigate = useNavigate()
  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-dark-bg">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <div className="w-20 h-20 bg-primary-50 dark:bg-primary-900/20 rounded-3xl flex items-center justify-center mx-auto mb-6">
          <AlertTriangle className="w-10 h-10 text-primary-500" />
        </div>
        <h1 className="text-6xl font-bold text-neutral-900 dark:text-white mb-4">404</h1>
        <p className="text-xl text-neutral-600 dark:text-neutral-400 mb-2">Page Not Found</p>
        <p className="text-neutral-500 mb-8">The page you're looking for doesn't exist.</p>
        <button onClick={() => navigate('/dashboard')} className="btn-primary btn-lg">
          <Home className="w-5 h-5" /> Back to Dashboard
        </button>
      </motion.div>
    </div>
  )
}
