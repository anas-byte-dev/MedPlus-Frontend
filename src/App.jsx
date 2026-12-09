import React, { useState, useEffect, Suspense, lazy } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { DoctorAppointments } from './pages/DoctorAppointments';
import { ListSkeleton } from './components/ui/Skeleton';

const PatientPanel = lazy(() => import('./pages/PatientPanel').then((m) => ({ default: m.PatientPanel })));
const DoctorPanel = lazy(() => import('./pages/DoctorPanel').then((m) => ({ default: m.DoctorPanel })));
const HospitalPanel = lazy(() => import('./pages/HospitalPanel').then((m) => ({ default: m.HospitalPanel })));
const AdminPanel = lazy(() => import('./pages/AdminPanel').then((m) => ({ default: m.AdminPanel })));
const AiHealthAssistant = lazy(() => import('./pages/AiHealthAssistant').then((m) => ({ default: m.AiHealthAssistant })));
const HowItWorks = lazy(() => import('./pages/HowItWorks').then((m) => ({ default: m.HowItWorks })));
const FaqSection = lazy(() => import('./pages/FaqSection').then((m) => ({ default: m.FaqSection })));
const Login = lazy(() => import('./pages/Login').then((m) => ({ default: m.Login })));

const HASH_TO_TAB = {
  '#/doctors': 'directory',
  '#/hospitals': 'directory',
  '#/how-it-works': 'how-it-works',
  '#/faq': 'faq',
  '#/patient': 'patient',
  '#/doctor': 'doctor',
  '#/hospital': 'hospital',
  '#/admin': 'admin',
  '#/assistant': 'ai-assistant',
  '#/login': 'login',
};

const TAB_TO_HASH = {
  directory: '#/doctors',
  'how-it-works': '#/how-it-works',
  faq: '#/faq',
  patient: '#/patient',
  doctor: '#/doctor',
  hospital: '#/hospital',
  admin: '#/admin',
  'ai-assistant': '#/assistant',
  login: '#/login',
};

const getTabFromHash = () => HASH_TO_TAB[window.location.hash] || null;

const AppContent = () => {
  const { user, loading, isPatient, isDoctor, isHospital, isAdmin } = useAuth();

  const [activeTab, setActiveTabState] = useState(() => getTabFromHash() || 'directory');

  const setActiveTab = (tab) => {
    setActiveTabState(tab);
    const nextHash = TAB_TO_HASH[tab] || '#/doctors';
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
  };

  useEffect(() => {
    const onHashChange = () => {
      const tab = getTabFromHash();
      if (tab) setActiveTabState(tab);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (loading) return;
    const roleDefault = isPatient
      ? 'patient'
      : isDoctor
      ? 'doctor'
      : isHospital
      ? 'hospital'
      : isAdmin
      ? 'admin'
      : 'directory';

    if (!user && ['patient', 'doctor', 'hospital', 'admin'].includes(activeTab)) {
      setActiveTab('login');
      return;
    }
    if (user && activeTab === 'login') {
      setActiveTab(roleDefault);
    }
  }, [user, loading, isPatient, isDoctor, isHospital, isAdmin]);

  const renderMain = () => {
    if (activeTab === 'directory') {
      return (
        <DoctorAppointments
          onNavigateLogin={() => setActiveTab('login')}
          onNavigateHowItWorks={() => setActiveTab('how-it-works')}
          onNavigateFaq={() => setActiveTab('faq')}
        />
      );
    }
    if (activeTab === 'how-it-works') {
      return (
        <HowItWorks
          onExploreDirectory={() => setActiveTab('directory')}
          onOpenFaq={() => setActiveTab('faq')}
        />
      );
    }
    if (activeTab === 'faq') {
      return (
        <FaqSection
          onExploreDirectory={() => setActiveTab('directory')}
          onOpenGuide={() => setActiveTab('how-it-works')}
        />
      );
    }
    if (activeTab === 'ai-assistant') {
      return <AiHealthAssistant />;
    }
    if (activeTab === 'login') {
      return <Login onSuccess={() => {}} />;
    }
    if (activeTab === 'patient') {
      return user && isPatient ? <PatientPanel /> : <Login onSuccess={() => setActiveTab('patient')} />;
    }
    if (activeTab === 'doctor') {
      return user && isDoctor ? <DoctorPanel /> : <Login onSuccess={() => setActiveTab('doctor')} />;
    }
    if (activeTab === 'hospital') {
      return user && isHospital ? <HospitalPanel /> : <Login onSuccess={() => setActiveTab('hospital')} />;
    }
    if (activeTab === 'admin') {
      return user && isAdmin ? <AdminPanel /> : <Login onSuccess={() => setActiveTab('admin')} />;
    }
    return <DoctorAppointments onNavigateLogin={() => setActiveTab('login')} />;
  };

  return (
    <div className="app-container">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />
      <main className="main-content">
        <Suspense
          fallback={
            <div className="page-shell">
              <ListSkeleton rows={4} />
            </div>
          }
        >
          {activeTab === 'directory' ? renderMain() : <div className="page-shell">{renderMain()}</div>}
        </Suspense>
      </main>
      <Footer setActiveTab={setActiveTab} />
    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}
