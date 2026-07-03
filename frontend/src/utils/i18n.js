/**
 * i18n Configuration — Multilingual Support
 * Supports: English, Hindi, Gujarati, Tamil, Marathi, Punjabi, Bengali
 */

import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'

// ------------------------------------
// Translation Resources
// ------------------------------------
const resources = {
  en: {
    translation: {
      // Navigation
      nav: {
        dashboard:      'Dashboard',
        patients:       'Patients',
        medicines:      'Medicines',
        doctors:        'Doctors',
        beds:           'Beds',
        laboratory:     'Laboratory',
        healthCenters:  'Health Centres',
        district:       'District Command',
        reports:        'Reports',
        settings:       'Settings',
        logout:         'Logout',
      },
      // Dashboard
      dashboard: {
        title:          'Command Center',
        subtitle:       'District Health Overview',
        todayPatients:  "Today's Patients",
        medicineAlerts: 'Medicine Alerts',
        availableBeds:  'Available Beds',
        doctorAttendance:'Doctor Attendance',
        criticalAlerts: 'Critical Alerts',
        aiSuggestions:  'AI Suggestions',
        recentActivity: 'Recent Activity',
        patientTrend:   'Patient Trend',
        bedOccupancy:   'Bed Occupancy',
        medicineStatus: 'Medicine Status',
        districtMap:    'District Map',
      },
      // Common
      common: {
        loading:    'Loading...',
        error:      'An error occurred',
        save:       'Save',
        cancel:     'Cancel',
        edit:       'Edit',
        delete:     'Delete',
        add:        'Add',
        search:     'Search',
        filter:     'Filter',
        export:     'Export',
        refresh:    'Refresh',
        viewAll:    'View All',
        noData:     'No data available',
        confirm:    'Confirm',
        back:       'Back',
        next:       'Next',
        submit:     'Submit',
        close:      'Close',
        status:     'Status',
        actions:    'Actions',
        name:       'Name',
        date:       'Date',
        time:       'Time',
        total:      'Total',
        active:     'Active',
        inactive:   'Inactive',
        critical:   'Critical',
        normal:     'Normal',
        warning:    'Warning',
      },
      // Auth
      auth: {
        login:          'Login',
        register:       'Register',
        forgotPassword: 'Forgot Password',
        email:          'Email Address',
        password:       'Password',
        confirmPassword:'Confirm Password',
        fullName:       'Full Name',
        role:           'Role',
        loginTitle:     'Welcome Back',
        loginSubtitle:  'Sign in to Smart Health Command Center',
        registerTitle:  'Create Account',
        noAccount:      "Don't have an account?",
        hasAccount:     'Already have an account?',
        signInGoogle:   'Continue with Google',
        resetSent:      'Password reset email sent!',
      },
      // Alerts
      alerts: {
        medicineShortage:  'Medicine Shortage',
        doctorAbsence:     'Doctor Absence',
        bedShortage:       'Bed Shortage',
        equipmentFailure:  'Equipment Failure',
        diseaseOutbreak:   'Disease Outbreak',
        criticalLoad:      'Critical Patient Load',
        noAlerts:          'No active alerts',
      },
      // AI
      ai: {
        assistant:       'AI Health Assistant',
        thinking:        'Analyzing...',
        askQuestion:     'Ask about health operations...',
        suggestions:     'AI Suggestions',
        forecast:        'AI Forecast',
        riskScore:       'Risk Score',
        insights:        'AI Insights',
        recommendation:  'Recommendation',
        generateReport:  'Generate AI Report',
      },
    },
  },

  hi: {
    translation: {
      nav: {
        dashboard:      'डैशबोर्ड',
        patients:       'मरीज़',
        medicines:      'दवाइयाँ',
        doctors:        'डॉक्टर',
        beds:           'बेड',
        laboratory:     'प्रयोगशाला',
        healthCenters:  'स्वास्थ्य केंद्र',
        district:       'जिला कमांड',
        reports:        'रिपोर्ट',
        settings:       'सेटिंग्स',
        logout:         'लॉगआउट',
      },
      dashboard: {
        title:          'कमांड सेंटर',
        subtitle:       'जिला स्वास्थ्य अवलोकन',
        todayPatients:  'आज के मरीज़',
        medicineAlerts: 'दवा अलर्ट',
        availableBeds:  'उपलब्ध बेड',
        doctorAttendance:'डॉक्टर उपस्थिति',
        criticalAlerts: 'गंभीर अलर्ट',
        aiSuggestions:  'AI सुझाव',
        recentActivity: 'हालिया गतिविधि',
      },
      common: {
        loading:    'लोड हो रहा है...',
        error:      'त्रुटि हुई',
        save:       'सहेजें',
        cancel:     'रद्द करें',
        search:     'खोजें',
        noData:     'कोई डेटा उपलब्ध नहीं',
        critical:   'गंभीर',
        normal:     'सामान्य',
        warning:    'चेतावनी',
      },
      auth: {
        login:          'लॉगिन',
        email:          'ईमेल पता',
        password:       'पासवर्ड',
        loginTitle:     'वापस स्वागत है',
        loginSubtitle:  'स्मार्ट हेल्थ कमांड सेंटर में लॉगिन करें',
      },
      ai: {
        assistant:   'AI स्वास्थ्य सहायक',
        thinking:    'विश्लेषण हो रहा है...',
        askQuestion: 'स्वास्थ्य संचालन के बारे में पूछें...',
      },
    },
  },

  gu: {
    translation: {
      nav: {
        dashboard:     'ડેશબોર્ડ',
        patients:      'દર્દીઓ',
        medicines:     'દવાઓ',
        doctors:       'ડૉક્ટર',
        beds:          'પથારી',
        laboratory:    'પ્રયોગશાળા',
        healthCenters: 'આરોગ્ય કેન્દ્ર',
        district:      'જિલ્લા કમાન્ડ',
        reports:       'અહેવાલ',
        logout:        'લૉગઆઉટ',
      },
      dashboard: {
        title:         'કમાન્ડ સેન્ટર',
        subtitle:      'જિલ્લા આરોગ્ય ઝાંખી',
        todayPatients: 'આજના દર્દીઓ',
        medicineAlerts:'દવા ચેતવણી',
        availableBeds: 'ઉપલબ્ધ પથારી',
      },
      common: {
        loading: 'લોડ થઈ રહ્યું છે...',
        save:    'સાચવો',
        search:  'શોધો',
      },
    },
  },

  ta: {
    translation: {
      nav: {
        dashboard:     'டாஷ்போர்டு',
        patients:      'நோயாளிகள்',
        medicines:     'மருந்துகள்',
        doctors:       'மருத்துவர்கள்',
        beds:          'படுக்கைகள்',
        laboratory:    'ஆய்வகம்',
        healthCenters: 'சுகாதார மையங்கள்',
        district:      'மாவட்ட கட்டளை',
        reports:       'அறிக்கைகள்',
        logout:        'வெளியேறு',
      },
      dashboard: {
        title:         'கட்டளை மையம்',
        subtitle:      'மாவட்ட சுகாதார கண்ணோட்டம்',
        todayPatients: "இன்றைய நோயாளிகள்",
      },
      common: {
        loading: 'ஏற்றுகிறது...',
        save:    'சேமி',
        search:  'தேடு',
      },
    },
  },

  mr: {
    translation: {
      nav: {
        dashboard:     'डॅशबोर्ड',
        patients:      'रुग्ण',
        medicines:     'औषधे',
        doctors:       'डॉक्टर',
        district:      'जिल्हा कमांड',
        logout:        'बाहेर पडा',
      },
      dashboard: {
        title:    'कमांड सेंटर',
        subtitle: 'जिल्हा आरोग्य आढावा',
      },
    },
  },
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng:   'en',
    defaultNS:     'translation',
    interpolation: { escapeValue: false },
    detection: {
      order:  ['localStorage', 'navigator'],
      caches: ['localStorage'],
      lookupLocalStorage: 'shcc-language',
    },
  })

export default i18n
