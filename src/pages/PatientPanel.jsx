import React, { useState, useEffect } from 'react';
import { Stethoscope, Calendar, MessageSquareHeart, UserCog } from 'lucide-react';
import API from '../api';
import { useAuth } from '../context/AuthContext';
import { DoctorAppointments } from './DoctorAppointments';
import { AiHealthAssistant } from './AiHealthAssistant';
import { AppointmentList } from '../components/appointments/AppointmentList';
import { AvatarBox } from '../components/ui/AvatarBox';
import { ProfileSettingsModal } from '../components/ui/ProfileSettingsModal';

export const PatientPanel = () => {
  const { user, isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('find-doctors');
  const [appointments, setAppointments] = useState([]);
  const [loadingAppointments, setLoadingAppointments] = useState(false);
  const [error, setError] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22, width: '100%' }}>
      <div
        style={{
          paddingBottom: 18,
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <AvatarBox
            src={user?.avatarUrl}
            name={user?.fullName || user?.email || 'Patient'}
            size={48}
            radius="10px"
            fontSize={17}
          />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  color: 'var(--accent-blue)',
                }}
              >
                Patient Desk
              </span>
            </div>
            <h1 className="display-heading" style={{ fontSize: 'clamp(1.5rem, 2.5vw, 1.95rem)', margin: 0 }}>
              {user?.fullName || 'Patient Portal'}
            </h1>
            <p style={{ fontSize: 13.5, color: 'var(--text-muted)', margin: '4px 0 0' }}>
              Schedule clinic visits, manage your OPD passes, or review general symptom guidance.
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
            <MessageSquareHeart size={14} />
            <span>Health Guidance</span>
          </button>

          <button
            type="button"
            onClick={() => setShowProfileModal(true)}
            className="btn btn-secondary btn-sm"
          >
            <UserCog size={14} />
            <span>Edit Details</span>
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

      <ProfileSettingsModal open={showProfileModal} onClose={() => setShowProfileModal(false)} />
    </div>
  );
};
