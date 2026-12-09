import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  Phone,
  Mail,
  CheckCircle2,
  XCircle,
  Search,
  RefreshCw,
  Download,
  AlertCircle,
  UserCog,
  UserPlus,
  Trash2,
} from 'lucide-react';
import API from '../api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/ui/StatusBadge';
import { AvatarBox } from '../components/ui/AvatarBox';
import { ListSkeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorBanner } from '../components/ui/StateDisplay';
import { ProfileSettingsModal } from '../components/ui/ProfileSettingsModal';
import { BookingModal } from '../components/appointments/BookingModal';
import { downloadAppointmentPdf } from '../utils/downloadPdf';

export const DoctorPanel = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [myDoctor, setMyDoctor] = useState(null);
  const [showWalkInModal, setShowWalkInModal] = useState(false);

  const fetchDoctorAppointments = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await API.get('/api/appointments');
      setAppointments(res.data || []);
    } catch (err) {
      console.error('Failed to fetch doctor appointments', err);
      setError(err.response?.data?.message || 'Failed to load your OPD queue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctorAppointments();
    API.get('/api/auth/profile')
      .then((res) => setMyDoctor(res.data?.doctor || null))
      .catch(() => {});
  }, [user]);

  const handleDeleteAppointment = async (id) => {
    setUpdatingId(id);
    setActionError(null);
    try {
      await API.delete(`/api/appointments/${id}`);
      setAppointments((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      setActionError(err.response?.data?.message || 'Could not remove appointment from your OPD queue.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleUpdateStatus = async (id, newStatus) => {
    setUpdatingId(id);
    setActionError(null);
    try {
      await API.patch(`/api/appointments/${id}/status`, { status: newStatus });
      setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status: newStatus } : a)));
    } catch (err) {
      setActionError(err.response?.data?.message || 'Could not update appointment status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredAppointments = appointments.filter((a) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !q ||
      a.patientName?.toLowerCase().includes(q) ||
      a.bookingReference?.toLowerCase().includes(q) ||
      a.symptoms?.toLowerCase().includes(q) ||
      a.patientPhone?.includes(q);
    const matchesStatus = statusFilter === 'ALL' || a.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const confirmedCount = appointments.filter((a) => a.status === 'CONFIRMED').length;
  const completedCount = appointments.filter((a) => a.status === 'COMPLETED').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, width: '100%' }}>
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
            src={myDoctor?.imageUrl || user?.avatarUrl}
            name={myDoctor?.name || user?.fullName || 'Doctor'}
            size={52}
            radius="10px"
            fontSize={18}
          />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
              <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--success)' }}>
                Attending Physician Console
              </span>
              {user?.medicalLicense && <span className="badge badge-secondary mono-code">{user.medicalLicense}</span>}
            </div>
            <h1 className="display-heading" style={{ fontSize: 'clamp(1.5rem, 2.5vw, 1.95rem)', margin: 0 }}>
              {user?.fullName || 'Physician OPD Schedule'}
            </h1>
            <p style={{ fontSize: 13.5, color: 'var(--text-muted)', margin: '4px 0 0' }}>
              Facility: <strong style={{ color: 'var(--text-main)' }}>{user?.hospital || 'Assigned Clinic'}</strong> ·{' '}
              Department: <strong style={{ color: 'var(--accent-blue)' }}>{user?.departmentName || 'General Medicine'}</strong>
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {myDoctor && (
            <button type="button" onClick={() => setShowWalkInModal(true)} className="btn btn-primary btn-sm">
              <UserPlus size={14} />
              <span>Add Patient</span>
            </button>
          )}
          <button type="button" onClick={() => setShowProfileModal(true)} className="btn btn-secondary btn-sm">
            <UserCog size={14} />
            <span>Edit OPD Details</span>
          </button>
          <button type="button" onClick={fetchDoctorAppointments} className="btn btn-secondary btn-sm">
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            <span>Refresh Queue</span>
          </button>
        </div>
      </div>

      <div
        className="surface-card"
        style={{
          padding: '14px 20px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: 16,
        }}
      >
        <div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>Total Scheduled</div>
          <div className="mono-code" style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-main)' }}>{appointments.length}</div>
        </div>
        <div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>Confirmed Pending</div>
          <div className="mono-code" style={{ fontSize: 22, fontWeight: 700, color: 'var(--success)' }}>{confirmedCount}</div>
        </div>
        <div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>Completed Visits</div>
          <div className="mono-code" style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-main)' }}>{completedCount}</div>
        </div>
      </div>

      <div className="surface-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: '1 1 260px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: '1 1 220px' }}>
              <Search size={15} color="var(--text-dim)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="search"
                aria-label="Search patients"
                placeholder="Search patient name, reference, phone, or symptom..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ paddingLeft: 36 }}
              />
            </div>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ flex: '0 1 160px', minWidth: 130 }}
            >
              <option value="ALL">All Statuses</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            Showing {filteredAppointments.length} consultations
          </span>
        </div>

        {error && <ErrorBanner message={error} onRetry={fetchDoctorAppointments} />}
        {actionError && <ErrorBanner message={actionError} />}

        {loading ? (
          <ListSkeleton rows={3} />
        ) : filteredAppointments.length === 0 ? (
          <EmptyState
            icon={AlertCircle}
            title="No patient consultations match your criteria"
            description="New bookings assigned to your clinic will appear in this OPD queue."
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {filteredAppointments.map((apt) => (
              <div
                key={apt.id}
                style={{
                  padding: 16,
                  borderRadius: 12,
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 14,
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 240, flex: '1 1 280px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 15.5, fontWeight: 700, color: 'var(--text-main)' }}>{apt.patientName}</span>
                    <StatusBadge status={apt.status} />
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 12.5, color: 'var(--text-muted)', flexWrap: 'wrap' }}>
                    {apt.patientPhone && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Phone size={12} /> {apt.patientPhone}
                      </span>
                    )}
                    {apt.patientEmail && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Mail size={12} /> {apt.patientEmail}
                      </span>
                    )}
                    <span>Ref: <code>{apt.bookingReference}</code></span>
                  </div>

                  {apt.symptoms && (
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
                      <strong>Concern:</strong> {apt.symptoms}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 150 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Calendar size={14} color="var(--accent-blue)" />
                    <span>{apt.appointmentDate}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Clock size={13} />
                    <span>{apt.timeSlot || 'Morning Session'}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--success)', fontWeight: 600 }}>
                    Fee: ₹{apt.consultationFee || 600}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  {apt.status === 'CONFIRMED' && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(apt.id, 'COMPLETED')}
                        disabled={updatingId === apt.id}
                        className="btn btn-sm"
                        style={{
                          backgroundColor: 'var(--success-light)',
                          borderColor: 'var(--success)',
                          color: 'var(--success)',
                        }}
                      >
                        <CheckCircle2 size={14} />
                        <span>Complete</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(apt.id, 'CANCELLED')}
                        disabled={updatingId === apt.id}
                        className="btn btn-sm"
                        style={{
                          backgroundColor: 'var(--danger-light)',
                          borderColor: 'var(--danger)',
                          color: 'var(--danger)',
                        }}
                      >
                        <XCircle size={14} />
                        <span>Cancel</span>
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => downloadAppointmentPdf(apt)}
                    className="btn btn-secondary btn-sm"
                  >
                    <Download size={13} />
                    <span>PDF Slip</span>
                  </button>
                  <button
                    type="button"
                    disabled={updatingId === apt.id}
                    onClick={() => handleDeleteAppointment(apt.id)}
                    className="btn btn-secondary btn-sm"
                    style={{ color: 'var(--danger)' }}
                    title="Remove appointment from OPD queue"
                  >
                    <Trash2 size={13} />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ProfileSettingsModal
        open={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        onSaved={(data) => {
          if (data?.doctor) setMyDoctor(data.doctor);
        }}
      />

      <BookingModal
        doctor={showWalkInModal ? myDoctor : null}
        user={null}
        onClose={() => setShowWalkInModal(false)}
        onBooked={() => fetchDoctorAppointments()}
      />
    </div>
  );
};
