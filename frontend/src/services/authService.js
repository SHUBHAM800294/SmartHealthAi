/**
 * Authentication Service — Smart Health Command Center
 * Firebase Auth + Firestore profile management.
 * All operations call real Firebase — no demo mode.
 */

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
} from 'firebase/auth'
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore'
import { auth, db } from './firebase'

// -------------------------------------------------------
// Role & Permission definitions
// -------------------------------------------------------
export const ROLES = {
  DISTRICT_OFFICER: 'district_officer',
  CMHO:             'cmho',
  HOSPITAL_ADMIN:   'hospital_admin',
  PHC_ADMIN:        'phc_admin',
  DOCTOR:           'doctor',
  PHARMACIST:       'pharmacist',
  LAB_TECH:         'lab_tech',
  RECEPTIONIST:     'receptionist',
  PATIENT:          'patient',
}

export const ROLE_PERMISSIONS = {
  district_officer: ['dashboard', 'district', 'patients', 'medicines', 'doctors', 'beds', 'laboratory', 'health_centers', 'reports', 'alerts'],
  cmho:             ['dashboard', 'district', 'patients', 'medicines', 'doctors', 'beds', 'laboratory', 'health_centers', 'reports', 'alerts'],
  hospital_admin:   ['dashboard', 'patients', 'medicines', 'doctors', 'beds', 'laboratory', 'reports'],
  phc_admin:        ['dashboard', 'patients', 'medicines', 'doctors', 'beds', 'laboratory'],
  doctor:           ['dashboard', 'patients', 'beds'],
  pharmacist:       ['dashboard', 'medicines'],
  lab_tech:         ['dashboard', 'laboratory'],
  receptionist:     ['dashboard', 'patients', 'beds'],
  patient:          ['dashboard'],
}

export const canAccess = (role, module) =>
  ROLE_PERMISSIONS[role]?.includes(module) ?? false

// -------------------------------------------------------
// Register
// -------------------------------------------------------
export const registerUser = async ({ email, password, displayName, role, healthCenterId }) => {
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password)
    const user = cred.user

    await updateProfile(user, { displayName })

    const profile = {
      uid:            user.uid,
      email:          user.email,
      displayName,
      role:           role || 'receptionist',
      healthCenterId: healthCenterId || null,
      isActive:       true,
      language:       'en',
      createdAt:      serverTimestamp(),
      updatedAt:      serverTimestamp(),
      lastLogin:      serverTimestamp(),
    }

    await setDoc(doc(db, 'users', user.uid), profile)
    return { user, profile }
  } catch (error) {
    throw _parseError(error)
  }
}

// -------------------------------------------------------
// Login with email & password
// -------------------------------------------------------
export const loginUser = async (email, password) => {
  try {
    const cred    = await signInWithEmailAndPassword(auth, email, password)
    const user    = cred.user
    const profile = await getUserProfile(user.uid)

    await updateDoc(doc(db, 'users', user.uid), { lastLogin: serverTimestamp() })

    return { user, profile }
  } catch (error) {
    throw _parseError(error)
  }
}

// -------------------------------------------------------
// Google Sign-In
// -------------------------------------------------------
export const loginWithGoogle = async () => {
  try {
    const provider = new GoogleAuthProvider()
    provider.addScope('email')
    const result = await signInWithPopup(auth, provider)
    const user   = result.user

    // Create profile document if this is the first sign-in
    const snap = await getDoc(doc(db, 'users', user.uid))
    if (!snap.exists()) {
      await setDoc(doc(db, 'users', user.uid), {
        uid:            user.uid,
        email:          user.email,
        displayName:    user.displayName,
        role:           'receptionist',
        healthCenterId: null,
        isActive:       true,
        language:       'en',
        createdAt:      serverTimestamp(),
        updatedAt:      serverTimestamp(),
        lastLogin:      serverTimestamp(),
      })
    } else {
      await updateDoc(doc(db, 'users', user.uid), { lastLogin: serverTimestamp() })
    }

    const profile = await getUserProfile(user.uid)
    return { user, profile }
  } catch (error) {
    throw _parseError(error)
  }
}

// -------------------------------------------------------
// Logout
// -------------------------------------------------------
export const logoutUser = async () => {
  try {
    await signOut(auth)
  } catch (error) {
    throw _parseError(error)
  }
}

// -------------------------------------------------------
// Password Reset
// -------------------------------------------------------
export const resetPassword = async (email) => {
  try {
    await sendPasswordResetEmail(auth, email)
  } catch (error) {
    throw _parseError(error)
  }
}

// -------------------------------------------------------
// Get user profile from Firestore
// -------------------------------------------------------
export const getUserProfile = async (uid) => {
  const snap = await getDoc(doc(db, 'users', uid))
  if (!snap.exists()) throw new Error('User profile not found. Please contact your administrator.')
  return { id: snap.id, ...snap.data() }
}

// -------------------------------------------------------
// Auth state observer
// -------------------------------------------------------
export const onAuthChange = (callback) =>
  onAuthStateChanged(auth, callback)

// -------------------------------------------------------
// Update user profile in Firestore
// -------------------------------------------------------
export const updateUserProfile = async (uid, updates) => {
  await updateDoc(doc(db, 'users', uid), {
    ...updates,
    updatedAt: serverTimestamp(),
  })
}

// -------------------------------------------------------
// Parse Firebase error codes into user-friendly messages
// -------------------------------------------------------
const _parseError = (error) => {
  const map = {
    'auth/user-not-found':        'No account found with this email address.',
    'auth/wrong-password':        'Incorrect password. Please try again.',
    'auth/invalid-credential':    'Invalid email or password.',
    'auth/email-already-in-use':  'An account already exists with this email.',
    'auth/weak-password':         'Password must be at least 6 characters.',
    'auth/invalid-email':         'Please enter a valid email address.',
    'auth/too-many-requests':     'Too many failed attempts. Please try again later.',
    'auth/network-request-failed':'Network error. Please check your connection.',
    'auth/popup-closed-by-user':  'Sign-in popup was closed before completing.',
    'auth/cancelled-popup-request': 'Another sign-in is already in progress.',
  }
  return new Error(map[error.code] || error.message)
}
