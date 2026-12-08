import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  User,
  Download,
  Copy,
  Check,
  X,
  Search,
  RefreshCw,
  Plus,
  CalendarCheck,
  AlertCircle,
} from 'lucide-react';
import API from '../../api';
import { StatusBadge } from '../ui/StatusBadge';
import { ListSkeleton } from '../ui/Skeleton';
import { EmptyState, ErrorBanner } from '../ui/StateDisplay';
import { Modal } from '../ui/Modal';
import { downloadAppointmentPdf } from '../../utils/downloadPdf';

export const AppointmentList = ({
  appointments,
  loading,
  error,
  onRetry,
  onExploreDoctors,
  isAuthenticated,
  onNavigateLogin,
  onRefreshAfterCancel,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [cancelItem, setCancelItem] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [cancelError, setCancelError] = useState(null);

  // Guest Reference Lookup & Guest Cancellation
  const [refInput, setRefInput] = useState('');
  const [refLoading, setRefLoading] = useState(false);
  const [refError, setRefError] = useState(null);
  const [lookedUpApt, setLookedUpApt] = useState(null);
  const [guestCancelModalOpen, setGuestCancelModalOpen] = useState(false);
  const [guestCancelPhone, setGuestCancelPhone] = useState('');
  const [guestCancelling, setGuestCancelling] = useState(false);
  const [guestCancelError, setGuestCancelError] = useState(null);
  const [guestCancelNotice, setGuestCancelNotice] = useState(null);

  const handleCopy = (id, refCode) => {
    navigator.clipboard.writeText(refCode);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleLookupRef = async (e) => {
    e.preventDefault();
    if (!refInput.trim()) return;
    setRefLoading(true);
    setRefError(null);
    setGuestCancelNotice(null);
    setLookedUpApt(null);
    try {
      const res = await API.get(`/api/appointments/ref/${encodeURIComponent(refInput.trim())}`);
      setLookedUpApt(res.data);
    } catch (err) {
      setRefError(err.response?.data?.message || 'No appointment found with that booking reference.');
    } finally {
      setRefLoading(false);
    }
  };

  const handleGuestCancelSubmit = async (e) => {
    e.preventDefault();
    if (!lookedUpApt) return;
    try {
      setGuestCancelling(true);
      setGuestCancelError(null);
      const res = await API.patch(
        `/api/appointments/ref/${encodeURIComponent(lookedUpApt.bookingReference)}/cancel`,
        { patientPhone: guestCancelPhone.trim() }
      );
      setLookedUpApt(res.data);
      setGuestCancelModalOpen(false);
      setGuestCancelPhone('');
      setGuestCancelNotice(`Booking ${res.data.bookingReference} was cancelled. Slot ${res.data.timeSlot} on ${res.data.appointmentDate} is now open again.`);
    } catch (err) {
      setGuestCancelError(err.response?.data?.message || 'Could not cancel booking. Check your mobile number and try again.');
    } finally {
      setGuestCancelling(false);
    }
  };

  const handleConfirmCancel = async (aptId) => {
    try {
      setCancellingId(aptId);
      setCancelError(null);
      await API.patch(`/api/appointments/${aptId}/cancel`);
      setCancelItem(null);
      onRefreshAfterCancel?.();
    } catch (err) {
      setCancelError(err.response?.data?.message || 'Could not cancel appointment.');
    } finally {
      setCancellingId(null);
    }
  };

  const filtered = appointments.filter((apt) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      apt.bookingReference?.toLowerCase().includes(q) ||
      apt.doctorName?.toLowerCase().includes(q) ||
      apt.patientName?.toLowerCase().includes(q) ||
      apt.hospital?.toLowerCase().includes(q) ||
      apt.city?.toLowerCase().includes(q)
    );
  });

  if (!isAuthenticated) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="surface-card" style={{ padding: 20 }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>Track Your OPD Appointment Pass</h2>
          <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginBottom: 14 }}>
            Enter your booking reference code (e.g. <code>MED-APT-...</code>) to view or download your OPD pass, or sign in to view all your consultations.
          </p>

          <form onSubmit={handleLookupRef} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: '1 1 260px' }}>
              <Search size={15} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder="Enter booking reference code (MED-APT-...)"
                value={refInput}
                onChange={(e) => setRefInput(e.target.value)}
                style={{ paddingLeft: 36 }}
              />
            </div>
            <button type="submit" disabled={refLoading || !refInput.trim()} className="btn btn-primary btn-sm">
              {refLoading ? 'Searching...' : 'Find Pass'}
            </button>
            {onNavigateLogin && (
              <button type="button" onClick={onNavigateLogin} className="btn btn-secondary btn-sm">
                Sign In to My Account
              </button>
            )}
          </form>

          {refError && <div style={{ marginTop: 12 }}><ErrorBanner message={refError} /></div>}

          {guestCancelNotice && (
            <div
              role="status"
              style={{
                marginTop: 12,
                padding: '10px 14px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--success-light)',
                border: '1px solid var(--success)',
                color: 'var(--success)',
                fontSize: 13,
              }}
            >
              {guestCancelNotice}
            </div>
          )}

          {lookedUpApt && (
            <div
              style={{
                marginTop: 16,
                padding: 16,
                borderRadius: 12,
                backgroundColor: 'var(--bg-muted)',
                border: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 12,
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <code style={{ fontWeight: 700, color: 'var(--accent-blue)' }}>{lookedUpApt.bookingReference}</code>
                  <StatusBadge status={lookedUpApt.status} />
                </div>
                <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{lookedUpApt.doctorName}</div>
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                  {lookedUpApt.hospital} ({lookedUpApt.city}) • {lookedUpApt.appointmentDate} at {lookedUpApt.timeSlot}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => downloadAppointmentPdf(lookedUpApt)}
                  className="btn btn-primary btn-sm"
                >
                  <Download size={14} />
                  <span>Download PDF Pass</span>
                </button>
                {lookedUpApt.status === 'CONFIRMED' && (
                  <button
                    type="button"
                    onClick={() => {
                      setGuestCancelError(null);
                      setGuestCancelPhone('');
                      setGuestCancelModalOpen(true);
                    }}
                    className="btn btn-secondary btn-sm"
                    style={{ color: 'var(--danger)' }}
                  >
                    <X size={14} />
                    <span>Cancel &amp; Reopen Slot</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <Modal
          open={guestCancelModalOpen}
          onClose={() => !guestCancelling && setGuestCancelModalOpen(false)}
          title="Cancel & Reopen OPD Slot"
          subtitle={lookedUpApt?.bookingReference || 'Verify Booking Contact'}
          maxWidth={440}
        >
          {lookedUpApt && (
            <form onSubmit={handleGuestCancelSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                Confirm cancellation for <strong>{lookedUpApt.doctorName}</strong> on{' '}
                <strong className="mono-code">{lookedUpApt.appointmentDate}</strong> at{' '}
                <strong className="mono-code">{lookedUpApt.timeSlot}</strong>. Once cancelled, this slot immediately opens again for booking.
              </p>

              <div>
                <label htmlFor="guest-cancel-phone" style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                  Registered Mobile Number *
                </label>
                <input
                  id="guest-cancel-phone"
                  type="tel"
                  required
                  placeholder="Enter mobile number used during booking"
                  value={guestCancelPhone}
                  onChange={(e) => setGuestCancelPhone(e.target.value)}
                />
              </div>

              {guestCancelError && <ErrorBanner message={guestCancelError} />}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setGuestCancelModalOpen(false)}
                  className="btn btn-secondary btn-sm"
                >
                  Keep Appointment
                </button>
                <button type="submit" disabled={guestCancelling || !guestCancelPhone.trim()} className="btn btn-danger btn-sm">
                  {guestCancelling ? 'Cancelling...' : 'Confirm Cancellation'}
                </button>
              </div>
            </form>
          )}
        </Modal>
      </div>
    );
  }

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div
        className="surface-card"
        style={{
          padding: 16,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={15} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="search"
            aria-label="Search consultations"
            placeholder="Filter by reference, doctor, hospital, or city..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ paddingLeft: 36 }}
          />
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" onClick={onRetry} className="btn btn-secondary btn-sm">
            <RefreshCw size={13} className={loading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>
          {onExploreDoctors && (
            <button type="button" onClick={onExploreDoctors} className="btn btn-primary btn-sm">
              <Plus size={13} />
              <span>Book New</span>
            </button>
          )}
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={onRetry} />}

      {loading ? (
        <ListSkeleton rows={3} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No scheduled appointments found"
          description="Book a consultation with a verified specialist to generate your OPD appointment pass."
          action={
            onExploreDoctors && (
              <button type="button" onClick={onExploreDoctors} className="btn btn-primary btn-sm">
                Browse Specialist Directory
              </button>
            )
          }
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map((apt) => (
            <div
              key={apt.id}
              className="surface-card"
              style={{
                padding: 18,
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 16,
              }}
            >
              <div style={{ flex: '1 1 280px', minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                  <code
                    style={{
                      fontWeight: 700,
                      fontSize: 12,
                      backgroundColor: 'var(--accent-blue-light)',
                      color: 'var(--accent-blue)',
                      padding: '2px 8px',
                      borderRadius: 6,
                    }}
                  >
                    {apt.bookingReference}
                  </code>
                  <StatusBadge status={apt.status} />
                  {apt.formattedBookingTime && (
                    <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      Booked {apt.formattedBookingTime}
                    </span>
                  )}
                </div>

                <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)', marginBottom: 2 }}>
                  {apt.doctorName}
                </h3>
                <p style={{ fontSize: 12.5, color: 'var(--accent-blue)', fontWeight: 600, marginBottom: 8 }}>
                  {apt.doctorSpecialty} • {apt.hospital} ({apt.city})
                </p>

                <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 12.5, color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Calendar size={13} color="var(--accent-blue)" />
                    <strong>{apt.appointmentDate}</strong>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Clock size={13} color="var(--warning)" />
                    <strong>{apt.timeSlot}</strong>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <User size={13} color="var(--success)" />
                    <span>{apt.patientName} ({apt.patientPhone})</span>
                  </span>
                </div>

                {(apt.symptoms || apt.reasonForVisit) && (
                  <p
                    style={{
                      fontSize: 12,
                      color: 'var(--text-secondary)',
                      marginTop: 8,
                      backgroundColor: 'var(--bg-muted)',
                      padding: '6px 10px',
                      borderRadius: 6,
                      borderLeft: '3px solid var(--accent-blue)',
                    }}
                  >
                    <strong>Reason:</strong> {apt.symptoms || apt.reasonForVisit}
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => downloadAppointmentPdf(apt)}
                  className="btn btn-primary btn-sm"
                >
                  <Download size={13} />
                  <span>PDF Pass</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(apt.id, apt.bookingReference)}
                  className="btn btn-secondary btn-sm"
                >
                  {copiedId === apt.id ? <Check size={13} color="var(--success)" /> : <Copy size={13} />}
                  <span>{copiedId === apt.id ? 'Copied' : 'Copy Ref'}</span>
                </button>
                {apt.status === 'CONFIRMED' && (
                  <button
                    type="button"
                    onClick={() => {
                      setCancelError(null);
                      setCancelItem(apt);
                    }}
                    className="btn btn-secondary btn-sm"
                    style={{ color: 'var(--danger)' }}
                  >
                    <X size={13} />
                    <span>Cancel</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(cancelItem)}
        onClose={() => !cancellingId && setCancelItem(null)}
        title="Cancel Appointment"
        subtitle="Confirmation Required"
        maxWidth={440}
      >
        {cancelItem && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <AlertCircle size={22} color="var(--danger)" style={{ flexShrink: 0, marginTop: 2 }} />
              <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
                Are you sure you want to cancel booking <strong>{cancelItem.bookingReference}</strong> with{' '}
                <strong>{cancelItem.doctorName}</strong> on {cancelItem.appointmentDate}?
              </p>
            </div>
            {cancelError && <ErrorBanner message={cancelError} />}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" onClick={() => setCancelItem(null)} className="btn btn-secondary btn-sm">
                Keep Appointment
              </button>
              <button
                type="button"
                onClick={() => handleConfirmCancel(cancelItem.id)}
                disabled={cancellingId === cancelItem.id}
                className="btn btn-danger btn-sm"
              >
                {cancellingId === cancelItem.id ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
};
