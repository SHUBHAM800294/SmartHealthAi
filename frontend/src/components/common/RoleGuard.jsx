/**
 * Role Guard — blocks access to modules user doesn't have permission for
 */

import React from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth }          from '../../context/AuthContext'
import { Shield }           from 'lucide-react'

export default function RoleGuard({ module, allowedRoles }) {
  const { canAccess, profile, hasRole } = useAuth()

  // Check allowed roles if specified
  if (allowedRoles && !hasRole(...allowedRoles)) {
    return <AccessDenied />
  }

  // Check module permission
  if (module && !canAccess(module)) {
    return <AccessDenied />
  }

  return <Outlet />
}

function AccessDenied() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <div className="w-16 h-16 bg-danger-50 dark:bg-danger-900/20 rounded-2xl flex items-center justify-center">
        <Shield className="w-8 h-8 text-danger-500" />
      </div>
      <div className="text-center">
        <h2 className="text-xl font-bold text-neutral-900 dark:text-white mb-2">Access Denied</h2>
        <p className="text-neutral-500 dark:text-neutral-400 max-w-sm">
          You don't have permission to access this module. Contact your administrator.
        </p>
      </div>
    </div>
  )
}
