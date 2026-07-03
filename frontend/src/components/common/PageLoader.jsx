/**
 * Full-page loading spinner
 */

import React from 'react'
import { Heart } from 'lucide-react'
import { motion } from 'framer-motion'

export default function PageLoader({ message = 'Loading...' }) {
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-white dark:bg-dark-bg z-50">
      <motion.div
        animate={{ scale: [1, 1.1, 1] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        className="w-16 h-16 bg-primary-100 dark:bg-primary-900/30 rounded-2xl flex items-center justify-center mb-4"
      >
        <Heart className="w-8 h-8 text-primary-600" />
      </motion.div>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex flex-col items-center gap-2"
      >
        <div className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.1 }}
              className="w-2 h-2 bg-primary-500 rounded-full"
            />
          ))}
        </div>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-2">{message}</p>
      </motion.div>
    </div>
  )
}
