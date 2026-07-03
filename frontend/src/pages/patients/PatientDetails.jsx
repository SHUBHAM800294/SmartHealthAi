import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, User, Phone, Calendar, Activity, Pill,
  FileText, Loader2, ClipboardList, Clock, Plus, Trash2, CheckCircle
} from 'lucide-react'
import { format } from 'date-fns'
import { patientAPI, medicineAPI, labAPI } from '../../services/apiService'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

export default function PatientDetails() {
  const { id }    = useParams()
  const navigate  = useNavigate()
  const { profile } = useAuth()
  const isDoctor = profile?.role === 'doctor'

  const [patient, setPatient] = useState(null)
  const [history, setHistory] = useState([])
  const [medicines, setMedicines] = useState([])
  const [labTests, setLabTests] = useState([])
  const [loading, setLoading] = useState(true)

  // Consultation Form State
  const [diagnosis, setDiagnosis] = useState('')
  const [notes, setNotes] = useState('')
  const [prescribedMeds, setPrescribedMeds] = useState([])
  const [selectedMedId, setSelectedMedId] = useState('')
  const [selectedMedQty, setSelectedMedQty] = useState(1)
  const [selectedLabTest, setSelectedLabTest] = useState('')
  const [submittingConsultation, setSubmittingConsultation] = useState(false)

  const loadAll = async () => {
    setLoading(true)
    try {
      const [patData, histData] = await Promise.all([
        patientAPI.getById(id),
        patientAPI.getHistory(id),
      ])
      setPatient(patData)
      setHistory(histData.visits || [])

      if (profile?.role === 'doctor' && profile?.healthCenterId) {
        const [medsData, testsData] = await Promise.all([
          medicineAPI.getAll({ health_center_id: profile.healthCenterId }),
          labAPI.getTests({ health_center_id: profile.healthCenterId }),
        ])
        setMedicines(medsData.medicines || [])
        setLabTests(testsData.tests || [])
      }
    } catch (err) {
      toast.error(`Error loading patient details: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [id, profile])

  const handleAddMed = () => {
    if (!selectedMedId) return
    const med = medicines.find((m) => m.id === selectedMedId)
    if (!med) return

    if (prescribedMeds.some((pm) => pm.medicineId === selectedMedId)) {
      toast.error('Medicine already added to prescription')
      return
    }

    if (med.quantity < selectedMedQty) {
      toast.error(`Insufficient stock! Only ${med.quantity} available.`)
      return
    }

    setPrescribedMeds([
      ...prescribedMeds,
      {
        medicineId: selectedMedId,
        name: med.name,
        quantity: Number(selectedMedQty),
      },
    ])
    setSelectedMedId('')
    setSelectedMedQty(1)
  }

  const handleRemoveMed = (medId) => {
    setPrescribedMeds(prescribedMeds.filter((pm) => pm.medicineId !== medId))
  }

  const handleSubmitConsultation = async (e) => {
    e.preventDefault()
    if (!diagnosis) {
      toast.error('Diagnosis is required')
      return
    }

    setSubmittingConsultation(true)
    try {
      const prescriptionStr = prescribedMeds
        .map((pm) => `${pm.name} (x${pm.quantity})`)
        .join(', ')

      // 1. Add visit
      await patientAPI.addVisit(id, {
        diagnosis,
        prescription: prescriptionStr || null,
        notes: notes || null,
      })

      // 2. Decrement medicine inventory
      for (const pm of prescribedMeds) {
        await medicineAPI.updateStock(pm.medicineId, {
          quantity_change: -pm.quantity,
          reason: 'dispensed',
          notes: `Dispensed to patient ${patient.name} during consultation`,
        })
      }

      // 3. Request lab test
      if (selectedLabTest) {
        const test = labTests.find((t) => t.id === selectedLabTest)
        if (test) {
          await labAPI.addSample({
            patient_name: patient.name,
            test_name: test.name,
            health_center_id: profile.healthCenterId,
            status: 'waiting',
          })
          toast.success(`Lab test '${test.name}' requested!`)
        }
      }

      toast.success('Consultation recorded successfully!')

      // Reset Form
      setDiagnosis('')
      setNotes('')
      setPrescribedMeds([])
      setSelectedLabTest('')

      // Reload
      await loadAll()
    } catch (err) {
      toast.error(`Failed to record consultation: ${err.message}`)
    } finally {
      setSubmittingConsultation(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
      </div>
    )
  }

  if (!patient) {
    return (
      <div className="card p-6 text-center text-neutral-500">
        Patient record not found.
      </div>
    )
  }

  const bloodGroup = patient.blood_group || patient.bloodGroup || 'Unknown'
  const lastVisitDate = patient.last_visit || patient.lastVisit

  return (
    <div className="space-y-6 max-w-4xl">
      <button onClick={() => navigate(-1)} className="btn-ghost btn-sm">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Col — Profile Summary */}
        <div className="md:col-span-1 space-y-6">
          <div className="card p-6 text-center">
            <div className="w-20 h-20 bg-primary-100 dark:bg-primary-900/30 rounded-3xl flex items-center justify-center mx-auto mb-4">
              <User className="w-10 h-10 text-primary-600" />
            </div>
            <h1 className="text-xl font-bold text-neutral-900 dark:text-white leading-tight">{patient.name}</h1>
            <p className="text-xs text-neutral-500 mt-1">UHID: {patient.uhid || 'Not Generated'}</p>
            <span className="badge-primary mt-3 inline-block capitalize">{patient.status}</span>
          </div>

          <div className="card p-4 space-y-3 text-sm">
            <h3 className="font-semibold text-neutral-900 dark:text-white border-b border-neutral-100 dark:border-dark-border pb-2">Demographics</h3>
            <div>
              <p className="text-xs text-neutral-400">Age & Gender</p>
              <p className="font-medium text-neutral-800 dark:text-white">{patient.age}y • {patient.gender === 'M' ? 'Male' : patient.gender === 'F' ? 'Female' : 'Other'}</p>
            </div>
            <div>
              <p className="text-xs text-neutral-400">Blood Group</p>
              <p className="font-medium text-neutral-800 dark:text-white">{bloodGroup}</p>
            </div>
            <div>
              <p className="text-xs text-neutral-400">Phone</p>
              <p className="font-medium text-neutral-800 dark:text-white">{patient.phone || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-neutral-400">Aadhaar</p>
              <p className="font-medium text-neutral-800 dark:text-white">{patient.aadhaar || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-neutral-400">Emergency Contact</p>
              <p className="font-medium text-neutral-800 dark:text-white">{patient.emergency_contact || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-neutral-400">Address</p>
              <p className="font-medium text-neutral-800 dark:text-white">{patient.address || '—'}</p>
            </div>
          </div>
        </div>

        {/* Right Col — Details, History, Consultation */}
        <div className="md:col-span-2 space-y-6">
          <div className="card p-6 space-y-4">
            <h2 className="text-lg font-bold text-neutral-900 dark:text-white border-b border-neutral-100 dark:border-dark-border pb-3">Clinical Profile</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="bg-neutral-50 dark:bg-dark-bg p-4 rounded-2xl">
                <p className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-1">Medical History</p>
                <p className="text-neutral-800 dark:text-white min-h-[40px] whitespace-pre-wrap">{patient.medical_history || 'No medical history recorded.'}</p>
              </div>

              <div className="bg-neutral-50 dark:bg-dark-bg p-4 rounded-2xl">
                <p className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-1">Allergies</p>
                <p className="text-danger-600 dark:text-danger-400 min-h-[40px] whitespace-pre-wrap font-medium">{patient.allergies || 'No allergies reported.'}</p>
              </div>
            </div>
          </div>

          {/* Doctor Only: Create Consultation Form */}
          {isDoctor && (
            <div className="card p-6">
              <h2 className="text-lg font-bold text-neutral-900 dark:text-white mb-4">Record New Consultation</h2>
              
              <form onSubmit={handleSubmitConsultation} className="space-y-4">
                <div>
                  <label className="label font-medium">Diagnosis *</label>
                  <input
                    className="input"
                    placeholder="E.g. Acute Viral Bronchitis"
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="label font-medium">Clinical Notes & Symptoms</label>
                  <textarea
                    className="input"
                    rows={2}
                    placeholder="Enter symptoms, patient vitals, advice, etc."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>

                {/* Prescribe Medicines */}
                <div className="border border-neutral-100 dark:border-dark-border p-4 rounded-2xl space-y-3">
                  <p className="text-sm font-semibold text-neutral-900 dark:text-white">Prescribe Medicines (Dispense from Inventory)</p>
                  
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <select
                        className="input"
                        value={selectedMedId}
                        onChange={(e) => setSelectedMedId(e.target.value)}
                      >
                        <option value="">Select Medicine</option>
                        {medicines.map((m) => (
                          <option key={m.id} value={m.id} disabled={m.quantity <= 0}>
                            {m.name} ({m.quantity} {m.unit} in stock)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="w-24">
                      <input
                        type="number"
                        min="1"
                        className="input"
                        value={selectedMedQty}
                        onChange={(e) => setSelectedMedQty(e.target.value)}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddMed}
                      className="btn-secondary"
                    >
                      <Plus className="w-4 h-4" /> Add
                    </button>
                  </div>

                  {prescribedMeds.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-neutral-50">
                      {prescribedMeds.map((pm) => (
                        <div key={pm.medicineId} className="flex justify-between items-center bg-neutral-50 dark:bg-dark-bg px-3 py-1.5 rounded-xl text-sm">
                          <span className="font-medium text-neutral-800 dark:text-white">{pm.name}</span>
                          <div className="flex items-center gap-3">
                            <span className="badge-primary">Qty: {pm.quantity}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveMed(pm.medicineId)}
                              className="text-danger-600 hover:text-danger-700"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Request Lab Tests */}
                <div>
                  <label className="label font-medium">Request Lab Test</label>
                  <select
                    className="input"
                    value={selectedLabTest}
                    onChange={(e) => setSelectedLabTest(e.target.value)}
                  >
                    <option value="">None</option>
                    {labTests.map((t) => (
                      <option key={t.id} value={t.id} disabled={t.status !== 'available'}>
                        {t.name} ({t.turnaround} turnaround)
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={submittingConsultation}
                  className="btn-primary w-full py-3"
                >
                  {submittingConsultation ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Recording...</>
                  ) : (
                    <>Submit Consultation & Dispense</>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* Visit & Consultation History */}
          <div className="card p-6">
            <h2 className="text-lg font-bold text-neutral-900 dark:text-white mb-4 flex items-center gap-2 border-b border-neutral-100 dark:border-dark-border pb-3">
              <ClipboardList className="w-5 h-5 text-primary-600" /> Visit & Consultation History
            </h2>
            {history.length === 0 ? (
              <p className="text-sm text-neutral-500">No visit history found.</p>
            ) : (
              <div className="space-y-4">
                {history.map((v, idx) => (
                  <div key={v.id || idx} className="border-b border-neutral-100 dark:border-dark-border pb-4 last:border-0 last:pb-0">
                    <div className="flex justify-between items-start">
                      <p className="font-semibold text-neutral-800 dark:text-white text-base">{v.diagnosis}</p>
                      <span className="text-xs text-neutral-500 flex items-center gap-1 bg-neutral-100 dark:bg-dark-border px-2.5 py-1 rounded-full">
                        <Clock className="w-3.5 h-3.5" />
                        {v.created_at ? format(new Date(v.created_at), 'dd MMM yyyy, hh:mm a') : '—'}
                      </span>
                    </div>
                    {v.prescription && (
                      <div className="flex gap-2 items-center bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400 text-xs px-3 py-2 rounded-xl mt-2">
                        <Pill className="w-4 h-4 flex-shrink-0" />
                        <p className="font-medium">{v.prescription}</p>
                      </div>
                    )}
                    {v.notes && (
                      <div className="mt-2 text-sm text-neutral-600 dark:text-neutral-400 bg-neutral-50 dark:bg-dark-bg p-3 rounded-xl italic border-l-2 border-neutral-200 dark:border-neutral-700">
                        "{v.notes}"
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
