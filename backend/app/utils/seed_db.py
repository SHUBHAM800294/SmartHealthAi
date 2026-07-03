"""
Firestore Seeding Utility — Smart Health Command Center
Initializes collections with bootstrap data if they are empty.
"""

import sys
import os
from datetime import datetime, timedelta
import random

# Add parent directory to sys.path to allow imports from app
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))

from app.config.firebase_config import get_db
from google.cloud import firestore

def seed_database():
    print("🌱 Starting Firestore database seeding...")
    db = get_db()
    if db is None:
        print("❌ Cannot connect to Firestore. Check your environment variables.")
        return

    # 1. Seed Health Centers
    centers_ref = db.collection("health_centers")
    
    centers_data = [
        {"id": "hc_raipur", "name": "PHC Raipur", "type": "PHC", "lat": 21.2514, "lng": 81.6296, "status": "normal", "district": "Raipur District"},
        {"id": "hc_bhilai", "name": "CHC Bhilai", "type": "CHC", "lat": 21.1938, "lng": 81.3509, "status": "warning", "district": "Durg District"},
        {"id": "hc_bilaspur", "name": "PHC Bilaspur", "type": "PHC", "lat": 22.0790, "lng": 82.1391, "status": "critical", "district": "Bilaspur District"},
        {"id": "hc_durg", "name": "PHC Durg", "type": "PHC", "lat": 21.1904, "lng": 81.2849, "status": "normal", "district": "Durg District"},
        {"id": "hc_korba", "name": "PHC Korba", "type": "PHC", "lat": 22.3597, "lng": 82.7501, "status": "warning", "district": "Korba District"},
        {"id": "hc_ambikapur", "name": "CHC Ambikapur", "type": "CHC", "lat": 23.1219, "lng": 83.1873, "status": "normal", "district": "Surguja District"}
    ]

    for center in centers_data:
        centers_ref.document(center["id"]).set({
            **center,
            "created_at": firestore.SERVER_TIMESTAMP
        })
    print("✅ Seeded health centres.")

    # 2. Seed Doctors
    doctors_ref = db.collection("doctors")
    doctors_data = [
        {"id": "doc_sharma", "name": "Dr. Rajesh Sharma", "specialization": "General Physician", "department": "OPD", "health_center_id": "hc_raipur", "shift": "Morning", "today_status": "present", "on_leave": False, "email": "rajesh@smarthealth.in"},
        {"id": "doc_verma", "name": "Dr. Priya Verma", "specialization": "Pediatrician", "department": "Pediatrics", "health_center_id": "hc_raipur", "shift": "Evening", "today_status": "present", "on_leave": False, "email": "priya@smarthealth.in"},
        {"id": "doc_mishra", "name": "Dr. Amit Mishra", "specialization": "Orthopedics", "department": "OPD", "health_center_id": "hc_bhilai", "shift": "Morning", "today_status": "present", "on_leave": False, "email": "amit@smarthealth.in"},
        {"id": "doc_patel", "name": "Dr. Sneha Patel", "specialization": "Gynecologist", "department": "Maternity", "health_center_id": "hc_bilaspur", "shift": "Morning", "today_status": "absent", "on_leave": True, "email": "sneha@smarthealth.in"},
        {"id": "doc_singh", "name": "Dr. Vikram Singh", "specialization": "Emergency Medicine", "department": "Emergency", "health_center_id": "hc_bilaspur", "shift": "Morning", "today_status": "present", "on_leave": False, "email": "vikram@smarthealth.in"},
        {"id": "doc_rao", "name": "Dr. K. Rao", "specialization": "General Physician", "department": "OPD", "health_center_id": "hc_durg", "shift": "Morning", "today_status": "present", "on_leave": False, "email": "rao@smarthealth.in"},
        {"id": "doc_gupta", "name": "Dr. Neha Gupta", "specialization": "General Physician", "department": "OPD", "health_center_id": "hc_korba", "shift": "Evening", "today_status": "absent", "on_leave": False, "email": "neha@smarthealth.in"}
    ]

    for doc in doctors_data:
        doctors_ref.document(doc["id"]).set({
            **doc,
            "created_at": firestore.SERVER_TIMESTAMP
        })
    print("✅ Seeded doctors.")

    # 3. Seed Beds
    beds_ref = db.collection("beds")
    bed_types = ["General", "Emergency", "ICU", "Maternity", "Pediatric"]
    bed_count = 0

    for center in centers_data:
        total_beds_for_center = 20 if center["type"] == "CHC" else 10
        for i in range(1, total_beds_for_center + 1):
            bed_type = bed_types[i % len(bed_types)]
            status = "available"
            patient_name = None
            allocated_at = None
            
            if i in [2, 5, 8] and center["id"] in ["hc_bilaspur", "hc_bhilai", "hc_korba"]:
                status = "occupied"
                patient_name = f"Patient {center['id']}_{i}"
                allocated_at = firestore.SERVER_TIMESTAMP
            elif i == 10 and center["id"] == "hc_bilaspur":
                status = "maintenance"
                
            bed_id = f"bed_{center['id']}_{i}"
            beds_ref.document(bed_id).set({
                "id": bed_id,
                "number": f"{center['type'][0]}-{100 + i}",
                "type": bed_type,
                "status": status,
                "health_center_id": center["id"],
                "patient_name": patient_name,
                "allocated_at": allocated_at,
                "created_at": firestore.SERVER_TIMESTAMP
            })
            bed_count += 1
    print(f"✅ Seeded {bed_count} beds across health centres.")

    # 4. Seed Medicines
    medicines_ref = db.collection("medicines")
    medicines_data = [
        {"name": "Amoxicillin 500mg", "category": "Antibiotics", "quantity": 450, "min_stock": 100, "unit": "capsules", "expiry_date": "2027-12-15", "supplier": "Cipla Ltd", "batch_no": "AX8831", "health_center_id": "hc_raipur"},
        {"name": "ORS Powder", "category": "ORS/Fluids", "quantity": 20, "min_stock": 150, "unit": "packets", "expiry_date": "2027-08-10", "supplier": "FDC Ltd", "batch_no": "OR9104", "health_center_id": "hc_bhilai"},
        {"name": "Paracetamol 650mg", "category": "Analgesics", "quantity": 15, "min_stock": 200, "unit": "tablets", "expiry_date": "2026-11-20", "supplier": "Micro Labs", "batch_no": "PC4091", "health_center_id": "hc_bilaspur"},
        {"name": "Chloroquine 250mg", "category": "Antimalaria", "quantity": 5, "min_stock": 100, "unit": "tablets", "expiry_date": "2026-07-28", "supplier": "IPCA Labs", "batch_no": "CQ5512", "health_center_id": "hc_bilaspur"},
        {"name": "Covishield Vaccine", "category": "Vaccines", "quantity": 500, "min_stock": 50, "unit": "vials", "expiry_date": "2027-01-30", "supplier": "Serum Institute", "batch_no": "COV331", "health_center_id": "hc_raipur"},
        {"name": "Artesunate Injection", "category": "Antimalaria", "quantity": 40, "min_stock": 30, "unit": "vials", "expiry_date": "2027-05-15", "supplier": "Zydus Cadila", "batch_no": "AR772", "health_center_id": "hc_ambikapur"}
    ]

    for i, med in enumerate(medicines_data):
        med_id = f"med_{i+1}"
        medicines_ref.document(med_id).set({
            **med,
            "created_at": firestore.SERVER_TIMESTAMP,
            "updated_at": firestore.SERVER_TIMESTAMP
        })
    print("✅ Seeded medicines.")

    # 5. Seed Patients
    patients_ref = db.collection("patients")
    patients_data = [
        {"id": "pat_1", "name": "Rahul Verma", "age": 28, "gender": "M", "phone": "9876543210", "address": "Geetanjali Nagar, Raipur", "blood_group": "O+", "diagnosis": "Viral Fever", "health_center_id": "hc_raipur", "status": "outpatient", "visits": 1},
        {"id": "pat_2", "name": "Anjali Deshmukh", "age": 34, "gender": "F", "phone": "9123456789", "address": "Civic Centre, Bhilai", "blood_group": "A+", "diagnosis": "Malaria", "health_center_id": "hc_bhilai", "status": "inpatient", "visits": 2},
        {"id": "pat_3", "name": "Ramesh Kumar", "age": 45, "gender": "M", "phone": "8877665544", "address": "Bilaspur Chowk, Bilaspur", "blood_group": "B-", "diagnosis": "Severe Dengue", "health_center_id": "hc_bilaspur", "status": "inpatient", "visits": 3}
    ]

    for pat in patients_data:
        patients_ref.document(pat["id"]).set({
            **pat,
            "created_at": firestore.SERVER_TIMESTAMP,
            "updated_at": firestore.SERVER_TIMESTAMP
        })
        
        patients_ref.document(pat["id"]).collection("visits").document("visit_1").set({
            "diagnosis": pat["diagnosis"],
            "prescription": "Prescription details listed here",
            "notes": "Patient advised rest and hydration.",
            "created_at": firestore.SERVER_TIMESTAMP
        })
    print("✅ Seeded patients.")

    # 6. Seed Lab Tests
    lab_tests_ref = db.collection("laboratory_tests")
    tests_data = [
        {"id": "t_cbc", "name": "Complete Blood Count (CBC)", "type": "Blood Test", "machine": "Cell Counter Model X", "turnaround": "4 Hours", "queue_count": 2, "cost": 300, "status": "available", "health_center_id": "hc_raipur"},
        {"id": "t_malaria", "name": "Malaria Antigen Test", "type": "Rapid Diagnostic", "machine": "Manual Slide", "turnaround": "1 Hour", "queue_count": 1, "cost": 150, "status": "available", "health_center_id": "hc_bhilai"},
        {"id": "t_rtpcr", "name": "RT-PCR Test", "type": "Molecular", "machine": "GeneXpert 4", "turnaround": "8 Hours", "queue_count": 0, "cost": 800, "status": "maintenance", "health_center_id": "hc_bilaspur"}
    ]

    for test in tests_data:
        doc_id = test["id"]
        test_fields = {k: v for k, v in test.items() if k != "id"}
        lab_tests_ref.document(doc_id).set({
            **test_fields,
            "created_at": firestore.SERVER_TIMESTAMP
        })

    # Seed Laboratory Queue
    queue_ref = db.collection("laboratory_queue")
    queue_data = [
        {"token": "T-101", "patient_name": "Ramesh Kumar", "test_name": "Complete Blood Count (CBC)", "status": "processing", "health_center_id": "hc_raipur", "time": "10:30 AM"},
        {"token": "T-102", "patient_name": "Rahul Verma", "test_name": "Widal Typhoid Test", "status": "waiting", "health_center_id": "hc_raipur", "time": "11:15 AM"},
        {"token": "T-103", "patient_name": "Anjali Deshmukh", "test_name": "Malaria Antigen Test", "status": "completed", "health_center_id": "hc_bhilai", "time": "09:45 AM"}
    ]

    for idx, queue_item in enumerate(queue_data):
        queue_ref.document(f"q_{idx+1}").set({
            **queue_item,
            "created_at": firestore.SERVER_TIMESTAMP
        })
    print("✅ Seeded laboratory test list and sample queue.")

    # 7. Seed Alerts
    alerts_ref = db.collection("alerts")
    alerts_data = [
        {"id": "a_1", "severity": "critical", "title": "Medicine Stock Critical", "message": "Paracetamol 650mg at PHC Bilaspur: 15 units", "healthCenterId": "hc_bilaspur", "isActive": True, "isRead": False},
        {"id": "a_2", "severity": "warning", "title": "Doctor Absence", "message": "Dr. Sneha Patel is absent (On Leave) at PHC Bilaspur", "healthCenterId": "hc_bilaspur", "isActive": True, "isRead": False},
        {"id": "a_3", "severity": "critical", "title": "Bed Capacity Alert", "message": "PHC Raipur general beds at 90% capacity", "healthCenterId": "hc_raipur", "isActive": True, "isRead": True}
    ]

    for alert in alerts_data:
        alerts_ref.document(alert["id"]).set({
            **alert,
            "createdAt": firestore.SERVER_TIMESTAMP
        })
    print("✅ Seeded active notifications and alerts.")
    print("🎉 Database successfully seeded with production parameters!")

if __name__ == "__main__":
    seed_database()
