/**
 * Firebase Initialization — Smart Health Command Center
 * Production-only. No demo mode, no fallbacks.
 * Requires all VITE_FIREBASE_* environment variables to be set.
 */

import { initializeApp, getApps } from 'firebase/app'
import { getAuth, connectAuthEmulator } from 'firebase/auth'
import {
  getFirestore,
  connectFirestoreEmulator,
  enableIndexedDbPersistence,
} from 'firebase/firestore'
import { getStorage, connectStorageEmulator } from 'firebase/storage'

const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId:     import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
}

// Avoid double-initialisation during Vite HMR
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0]

export const auth    = getAuth(app)
export const db      = getFirestore(app)
export const storage = getStorage(app)

// FCM — loaded lazily so it never blocks the main bundle
export let messaging = null
import('firebase/messaging').then(({ getMessaging, isSupported }) => {
  isSupported()
    .then((ok) => { if (ok) messaging = getMessaging(app) })
    .catch(() => {})
}).catch(() => {})

// Offline persistence (production only)
if (import.meta.env.PROD) {
  enableIndexedDbPersistence(db).catch((err) => {
    if (!['failed-precondition', 'unimplemented'].includes(err.code)) {
      console.warn('Firestore persistence:', err.code)
    }
  })
}

// Local emulators (opt-in via env var)
if (import.meta.env.DEV && import.meta.env.VITE_USE_EMULATORS === 'true') {
  connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, 'localhost', 8080)
  connectStorageEmulator(storage, 'localhost', 9199)
  console.info('🔥 Using Firebase Emulators')
}

export default app
