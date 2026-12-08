import React, { useState, useEffect } from 'react';
import {
  Stethoscope,
  Calendar,
  Clock,
  Phone,
  Mail,
  CheckCircle2,
  XCircle,
  Search,
  RefreshCw,
  Download,
  FileText,
  AlertCircle,
} from 'lucide-react';
import API from '../api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ListSkeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorBanner } from '../components/ui/StateDisplay';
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
  }, [user]);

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
        className="surface-card"
        style={{
          padding: '20px 24px',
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
              backgroundColor: 'var(--success-light)',
              color: 'var(--success)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Stethoscope size={22} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h1 style={{ fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                {user?.fullName || 'Physician OPD Schedule'}
              </h1>
              <span className="badge badge-emerald">Attending Physician</span>
              {user?.medicalLicense && <span className="badge badge-secondary">{user.medicalLicense}</span>}
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '4px 0 0' }}>
              Facility: <strong style={{ color: 'var(--text-main)' }}>{user?.hospital || 'Assigned Clinic'}</strong> •{' '}
              Specialty: <strong style={{ color: 'var(--accent-blue)' }}>{user?.departmentName || 'General Medicine'}</strong>
            </p>
          </div>
        </div>

        <button type="button" onClick={fetchDoctorAppointments} className="btn btn-secondary btn-sm">
          <RefreshCw size={14} className={loading ? 'spin' : ''} />
          <span>Refresh Queue</span>
        </button>
      </div>

      <div className="kpi-stats-grid">
        <div className="surface-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: 'var(--accent-blue-light)', color: 'var(--accent-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Calendar size={20} />
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Total Scheduled</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-main)' }}>{appointments.length}</div>
          </div>
        </div>

        <div className="surface-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: 'var(--success-light)', color: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CheckCircle2 size={20} />
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Confirmed Pending</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--success)' }}>{confirmedCount}</div>
          </div>
        </div>

        <div className="surface-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: 'var(--bg-muted)', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FileText size={20} />
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Completed Visits</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-main)' }}>{completedCount}</div>
          </div>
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
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
