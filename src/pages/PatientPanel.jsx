import React, { useState, useEffect } from 'react';
import { Stethoscope, Calendar, Sparkles, User } from 'lucide-react';
import API from '../api';
import { useAuth } from '../context/AuthContext';
import { DoctorAppointments } from './DoctorAppointments';
import { AiHealthAssistant } from './AiHealthAssistant';
import { AppointmentList } from '../components/appointments/AppointmentList';

export const PatientPanel = () => {
  const { user, isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('find-doctors');
  const [appointments, setAppointments] = useState([]);
  const [loadingAppointments, setLoadingAppointments] = useState(false);
  const [error, setError] = useState(null);

  const fetchMyAppointments = async () => {
    if (!user) return;
    setLoadingAppointments(true);
    setError(null);
    try {
      const res = await API.get('/api/appointments');
      setAppointments(res.data || []);
    } catch (err) {
      console.error('Failed to load patient appointments', err);
      setError(err.response?.data?.message || 'Unable to load your scheduled consultations.');
    } finally {
      setLoadingAppointments(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'my-appointments') {
      fetchMyAppointments();
    }
  }, [activeTab, user]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, width: '100%' }}>
      <div
        className="surface-card"
        style={{
          padding: '20px 22px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              width: 46,
              height: 46,
              borderRadius: 12,
              backgroundColor: 'var(--accent-blue-light)',
              color: 'var(--accent-blue)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <User size={22} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h1 style={{ fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                {user?.fullName || 'Patient Portal'}
              </h1>
              <span className="badge badge-blue">Patient Portal</span>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '3px 0 0' }}>
              Schedule specialist appointments, download OPD passes, and access symptom guidance.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setActiveTab('find-doctors')}
            className={`btn btn-sm ${activeTab === 'find-doctors' ? 'btn-primary' : 'btn-secondary'}`}
          >
            <Stethoscope size={14} />
            <span>Find & Book Doctors</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('my-appointments')}
            className={`btn btn-sm ${activeTab === 'my-appointments' ? 'btn-primary' : 'btn-secondary'}`}
          >
            <Calendar size={14} />
            <span>My Consultations{appointments.length > 0 ? ` (${appointments.length})` : ''}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ai-assistant')}
            className={`btn btn-sm ${activeTab === 'ai-assistant' ? 'btn-primary' : 'btn-secondary'}`}
          >
            <Sparkles size={14} />
            <span>Health Assistant</span>
          </button>
        </div>
      </div>

      {activeTab === 'find-doctors' && (
        <DoctorAppointments
          hideConsultationsTab
          onAppointmentBooked={() => fetchMyAppointments()}
        />
      )}

      {activeTab === 'my-appointments' && (
        <AppointmentList
          appointments={appointments}
          loading={loadingAppointments}
          error={error}
          onRetry={fetchMyAppointments}
          onExploreDoctors={() => setActiveTab('find-doctors')}
          isAuthenticated={isAuthenticated}
          onRefreshAfterCancel={fetchMyAppointments}
        />
      )}

      {activeTab === 'ai-assistant' && <AiHealthAssistant />}
    </div>
  );
};
