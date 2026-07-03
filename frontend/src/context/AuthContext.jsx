/**
 * Authentication Context — Smart Health Command Center
 * Wraps Firebase Auth state. No demo mode.
 */

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import {
  onAuthChange,
  getUserProfile,
  logoutUser,
  ROLE_PERMISSIONS,
} from '../services/authService'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user,    setUser]    = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState(null)

  useEffect(() => {
    let cancelled = false

    const unsubscribe = onAuthChange(async (firebaseUser) => {
      if (cancelled) return
      setError(null)

      try {
        if (firebaseUser) {
          setUser(firebaseUser)
          const userProfile = await getUserProfile(firebaseUser.uid)
          if (!cancelled) setProfile(userProfile)
        } else {
          setUser(null)
          setProfile(null)
        }
      } catch (err) {
        console.error('Auth context error:', err.message)
        if (!cancelled) setError(err.message)
        // Keep the firebase user object but clear the profile so role-based
        // guards fall back to denying access rather than crashing.
        if (!cancelled) setProfile(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })

    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [])

  const logout = useCallback(async () => {
    await logoutUser()
    setUser(null)
    setProfile(null)
  }, [])

  const refreshProfile = useCallback(async () => {
    if (!user) return
    const updated = await getUserProfile(user.uid)
    setProfile(updated)
  }, [user])

  const canAccess = useCallback(
    (module) => {
      if (!profile?.role) return false
      return ROLE_PERMISSIONS[profile.role]?.includes(module) ?? false
    },
    [profile],
  )

  const hasRole = useCallback(
    (...roles) => roles.includes(profile?.role),
    [profile],
  )

  const value = {
    user,
    profile,
    loading,
    error,
    logout,
    refreshProfile,
    canAccess,
    hasRole,
    isAuthenticated:    !!user,
    isAdmin:            ['district_officer', 'cmho', 'hospital_admin', 'phc_admin'].includes(profile?.role),
    isDoctor:           profile?.role === 'doctor',
    isPharmacist:       profile?.role === 'pharmacist',
    isLabTech:          profile?.role === 'lab_tech',
    isPatient:          profile?.role === 'patient',
    isDistrictOfficer:  ['district_officer', 'cmho'].includes(profile?.role),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

export default AuthContext
