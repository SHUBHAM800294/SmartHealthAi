/**
 * Alert Context — Real-time Firestore subscription.
 * No mock data, no demo mode.
 */

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import {
  collection,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  doc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore'
import { db }      from '../services/firebase'
import { useAuth } from './AuthContext'

const AlertContext = createContext(null)

export const AlertProvider = ({ children }) => {
  const { profile, isAuthenticated } = useAuth()

  const [alerts,      setAlerts]      = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading,     setLoading]     = useState(true)

  useEffect(() => {
    if (!isAuthenticated || !profile) {
      setAlerts([])
      setUnreadCount(0)
      setLoading(false)
      return
    }

    let alertQuery

    if (['district_officer', 'cmho'].includes(profile.role)) {
      alertQuery = query(
        collection(db, 'alerts'),
        where('isActive', '==', true),
        orderBy('createdAt', 'desc'),
        limit(50),
      )
    } else if (profile.healthCenterId) {
      alertQuery = query(
        collection(db, 'alerts'),
        where('healthCenterId', '==', profile.healthCenterId),
        where('isActive', '==', true),
        orderBy('createdAt', 'desc'),
        limit(30),
      )
    } else {
      setLoading(false)
      return
    }

    const unsubscribe = onSnapshot(
      alertQuery,
      (snapshot) => {
        const data = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
        setAlerts(data)
        setUnreadCount(data.filter((a) => !a.isRead).length)
        setLoading(false)
      },
      (err) => {
        console.error('Alert subscription error:', err.message)
        setLoading(false)
      },
    )

    return unsubscribe
  }, [isAuthenticated, profile?.uid, profile?.role, profile?.healthCenterId])

  /** Mark alert as read in Firestore + update local state immediately */
  const markAsRead = useCallback(async (alertId) => {
    setAlerts((prev) => prev.map((a) => (a.id === alertId ? { ...a, isRead: true } : a)))
    setUnreadCount((prev) => Math.max(0, prev - 1))

    try {
      await updateDoc(doc(db, 'alerts', alertId), {
        isRead: true,
        readAt: serverTimestamp(),
      })
    } catch (err) {
      console.error('markAsRead failed:', err.message)
    }
  }, [])

  const getCriticalAlerts = useCallback(
    () => alerts.filter((a) => a.severity === 'critical'),
    [alerts],
  )

  return (
    <AlertContext.Provider
      value={{
        alerts,
        unreadCount,
        loading,
        markAsRead,
        getCriticalAlerts,
        criticalCount: getCriticalAlerts().length,
      }}
    >
      {children}
    </AlertContext.Provider>
  )
}

export const useAlerts = () => {
  const ctx = useContext(AlertContext)
  if (!ctx) throw new Error('useAlerts must be used within AlertProvider')
  return ctx
}

export default AlertContext
