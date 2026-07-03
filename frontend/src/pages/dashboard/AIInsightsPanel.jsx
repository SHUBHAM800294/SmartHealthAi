/**
 * AI Insights Panel — Dashboard sidebar widget
 * Shows AI-generated recommendations and predictions
 */

import React from 'react'
import { motion } from 'framer-motion'
import { Sparkles, AlertCircle, Loader2, TrendingUp, ChevronRight } from 'lucide-react'
import clsx from 'clsx'

const RISK_CONFIG = {
  low:      { color: 'text-success-600 dark:text-success-400', bg: 'bg-success-50 dark:bg-success-900/20', label: 'Low Risk' },
  medium:   { color: 'text-warning-600 dark:text-warning-400', bg: 'bg-warning-50 dark:bg-warning-900/20', label: 'Medium Risk' },
  high:     { color: 'text-danger-600  dark:text-danger-400',  bg: 'bg-danger-50  dark:bg-danger-900/20',  label: 'High Risk' },
  critical: { color: 'text-danger-700  dark:text-danger-300',  bg: 'bg-danger-100 dark:bg-danger-900/30',  label: 'Critical' },
}

export default function AIInsightsPanel({ insights }) {
  const riskConfig = RISK_CONFIG[insights?.riskLevel] || RISK_CONFIG.medium

  return (
    <div className="card overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-700 px-4 py-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-white" />
          <h2 className="text-sm font-semibold text-white">AI Insights</h2>
          <span className="ml-auto text-xs text-primary-200">Gemini Pro</span>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {!insights ? (
          <div className="flex items-center gap-2 text-neutral-500 py-4">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm">Analyzing district data...</span>
          </div>
        ) : (
          <>
            {/* Risk Level */}
            <div className={clsx('flex items-center justify-between p-3 rounded-xl', riskConfig.bg)}>
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">District Risk Level</span>
              <span className={clsx('text-sm font-bold', riskConfig.color)}>{riskConfig.label}</span>
            </div>

            {/* Summary */}
            <div>
              <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider mb-1.5">
                Summary
              </p>
              <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                {insights.summary}
              </p>
            </div>

            {/* Top Recommendation */}
            <div className="p-3 bg-primary-50 dark:bg-primary-900/20 rounded-xl border border-primary-200 dark:border-primary-800">
              <div className="flex items-start gap-2">
                <TrendingUp className="w-4 h-4 text-primary-600 dark:text-primary-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-primary-700 dark:text-primary-300 mb-1">
                    Top Recommendation
                  </p>
                  <p className="text-xs text-primary-600 dark:text-primary-400 leading-relaxed">
                    {insights.topRecommendation}
                  </p>
                </div>
              </div>
            </div>

            {/* Predicted Issues */}
            <div>
              <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider mb-2">
                Predicted Issues
              </p>
              <ul className="space-y-2">
                {insights.predictedIssues?.map((issue, i) => (
                  <motion.li
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="flex items-start gap-2 text-xs text-neutral-700 dark:text-neutral-300"
                  >
                    <AlertCircle className="w-3.5 h-3.5 text-warning-500 flex-shrink-0 mt-0.5" />
                    {issue}
                  </motion.li>
                ))}
              </ul>
            </div>

            {/* View Full Report Link */}
            <button className="flex items-center gap-1 text-xs text-primary-600 dark:text-primary-400 hover:underline font-medium">
              View full AI analysis
              <ChevronRight className="w-3 h-3" />
            </button>
          </>
        )}
      </div>
    </div>
  )
}
