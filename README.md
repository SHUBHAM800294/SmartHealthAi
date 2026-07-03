# 🏥 Smart Health Command Center

> **AI-Powered District Health Management Platform**  
> *Build with AI: Code for Communities — Google Cloud Hackathon*

[![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=flat&logo=firebase&logoColor=black)](https://firebase.google.com)
[![Gemini AI](https://img.shields.io/badge/Gemini-4285F4?style=flat&logo=google&logoColor=white)](https://deepmind.google/technologies/gemini)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat&logo=react)](https://react.dev)
[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)

---

## 🎯 Problem Statement

India's Primary Health Centres (PHCs) and Community Health Centres (CHCs) suffer from:
- Medicine stock-outs with no advance warning
- No real-time operational visibility for district officers
- Manual inventory and attendance management
- Unmanaged patient footfall and bed allocation
- No AI decision support for administrators

## 💡 Solution

An **AI Decision Support Platform** that continuously monitors healthcare operations, predicts future shortages, generates intelligent recommendations, and provides a District Command Center for administrators.

---

## 🚀 Features

### Core Modules
| Module | Description |
|--------|-------------|
| 🗺️ District Command Center | AI-powered district-wide health map and analytics |
| 👥 Patient Management | Registration, history, prescriptions, visit tracking |
| 💊 Medicine Inventory | CRUD, low-stock alerts, expiry tracking, redistribution AI |
| 👨‍⚕️ Doctor Management | Profiles, attendance, leave, shift management |
| 🛏️ Bed Management | Real-time occupancy with visual grid allocation |
| 🔬 Laboratory | Test availability, machine status, sample queue |
| 🏥 Health Centres | PHC/CHC management with performance scoring |
| 📊 Reports | AI-generated PDF reports (daily/weekly/monthly) |

### AI Features (Google Gemini)
- **Medicine Demand Forecast** — Predict stock-outs days in advance
- **Patient Footfall Prediction** — Anticipate surge events
- **Disease Trend Analysis** — Early outbreak detection
- **AI Recommendations Engine** — Prioritized operational actions
- **District Summary Reports** — Auto-generated for administrators
- **Natural Language Q&A** — Ask operational questions in plain language
- **Multilingual Support** — English, Hindi, Gujarati, Tamil, Marathi

### Smart Alerts
- Medicine shortage
- Doctor absence
- Bed shortage
- Equipment failure
- Disease outbreak detection
- Critical patient load

---

## 🛠️ Tech Stack

```
Frontend:  React 18 + Vite + Tailwind CSS + Framer Motion
           React Router + React Hook Form + Recharts + React Leaflet

Backend:   FastAPI (Python) + Pydantic + Uvicorn

Database:  Firebase Firestore

Auth:      Firebase Authentication (Email + Google OAuth)

Storage:   Firebase Storage

AI:        Google Gemini Pro (via google-generativeai SDK)

Hosting:   Firebase Hosting (Frontend) + Google Cloud Run (Backend)
```

---

## 📁 Project Structure

```
smart-health-command-center/
├── frontend/                     # React + Vite frontend
│   ├── src/
│   │   ├── components/           # Reusable components
│   │   │   ├── ai/               # AI widget, insights
│   │   │   ├── alerts/           # Alert feed
│   │   │   ├── charts/           # Recharts components
│   │   │   ├── common/           # Shared UI components
│   │   │   ├── layout/           # Sidebar, Navbar
│   │   │   └── maps/             # Leaflet map
│   │   ├── context/              # React contexts (Auth, Theme, Alerts)
│   │   ├── hooks/                # Custom React hooks
│   │   ├── layouts/              # Page layouts
│   │   ├── pages/                # Route pages
│   │   │   ├── auth/             # Login, Register, ForgotPassword
│   │   │   ├── dashboard/        # Command center dashboard
│   │   │   ├── patients/         # Patient management
│   │   │   ├── medicines/        # Inventory management
│   │   │   ├── doctors/          # Doctor management
│   │   │   ├── beds/             # Bed management
│   │   │   ├── laboratory/       # Lab management
│   │   │   ├── health-centers/   # PHC/CHC management
│   │   │   ├── district/         # District command
│   │   │   └── reports/          # Reports generation
│   │   ├── services/             # Firebase + API services
│   │   └── utils/                # i18n, helpers
│   └── package.json
│
├── backend/                      # FastAPI backend
│   ├── app/
│   │   ├── config/               # Settings, Firebase config
│   │   ├── middleware/           # Auth middleware
│   │   ├── routers/              # API endpoints
│   │   ├── services/             # Gemini AI service
│   │   └── main.py               # App entry point
│   ├── requirements.txt
│   └── Dockerfile                # Cloud Run deployment
│
├── firestore.rules               # Firestore security rules
├── firestore.indexes.json        # Firestore query indexes
├── firebase.json                 # Firebase hosting config
└── README.md
```

---

## ⚡ Quick Start

### Prerequisites
- Node.js 18+
- Python 3.11+
- Firebase project (free tier works)
- Google AI Studio account (for Gemini API key)

### 1. Firebase Setup

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable **Authentication** (Email/Password + Google)
3. Enable **Firestore Database**
4. Enable **Storage**
5. Get Web App credentials from Project Settings
6. Generate a Service Account key for the backend

### 2. Frontend Setup

```bash
cd frontend
cp .env.example .env
# Fill in Firebase credentials in .env

npm install
npm run dev
# Opens at http://localhost:3000
```

### 3. Backend Setup

```bash
cd backend
cp .env.example .env
# Fill in Firebase service account and Gemini API key

python -m venv venv
venv\Scripts\activate   # Windows
# OR: source venv/bin/activate  (Linux/Mac)

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
# API at http://localhost:8000
# Swagger docs at http://localhost:8000/api/docs (dev only)
```

### 4. Deploy Firestore Rules

```bash
firebase login
firebase deploy --only firestore:rules,firestore:indexes
```

### 5. Deploy Frontend

```bash
cd frontend
npm run build
firebase deploy --only hosting
```

### 6. Deploy Backend to Cloud Run

```bash
cd backend
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/shcc-api
gcloud run deploy shcc-api \
  --image gcr.io/YOUR_PROJECT_ID/shcc-api \
  --platform managed \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars="ENVIRONMENT=production,GEMINI_API_KEY=your_key"
```

---

## 🔐 User Roles

| Role | Access |
|------|--------|
| District Officer | Full district view + all modules |
| CMHO | Full district view + all modules |
| Hospital Admin | Centre-level all modules |
| PHC Admin | Centre-level all modules |
| Doctor | Patients + Beds |
| Pharmacist | Medicines only |
| Lab Technician | Laboratory only |
| Receptionist | Patients + Beds |
| Patient | Limited dashboard |

---

## 🌐 Supported Languages

English • हिंदी • ગુજરાતી • தமிழ் • मराठी

(AI responses also multilingual via Gemini)

---

## 📸 Screenshots

| Dashboard | District Map | AI Assistant |
|-----------|-------------|--------------|
| Command center overview | Real-time PHC/CHC map | Gemini AI chat widget |

---

## 🏆 Hackathon — Google Cloud "Build with AI: Code for Communities"

This project addresses India's rural healthcare challenge by combining:
- **Google Gemini Pro** for intelligent health operations analysis
- **Firebase** for real-time data synchronization  
- **Google Cloud Run** for scalable backend deployment
- **React + modern UI** for accessibility across devices

**Impact:** Potentially serving 25,000+ PHCs and 5,000+ CHCs across India's 740 districts.

---

## 📄 License

MIT License — See [LICENSE](LICENSE) file

---

*Built with ❤️ for India's Healthcare Workers*
