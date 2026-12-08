import React, { useState, useEffect, useCallback } from 'react';
import {
  Building2,
  Activity,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Download,
  Printer,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import API from '../../api';
import { Modal } from '../ui/Modal';
import { downloadAppointmentPdf } from '../../utils/downloadPdf';
import { getTodayIST } from '../doctors/DoctorProfileModal';

export const BookingModal = ({
  doctor,
  user,
  initialDate,
  initialSlot,
  onClose,
  onBooked,
  onViewConsultations,
}) => {
  const todayIST = getTodayIST();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [confirmed, setConfirmed] = useState(null);
  const [copiedRef, setCopiedRef] = useState(false);

  const [availability, setAvailability] = useState(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState(null);

  const [formData, setFormData] = useState({
    patientName: '',
    patientPhone: '',
    patientEmail: '',
    patientAge: '',
    patientGender: 'Male',
    appointmentDate: todayIST,
    timeSlot: '',
    symptoms: '',
    consultationType: 'In-Person Clinic Visit',
  });

  const loadAvailability = useCallback(async (docId, dateStr, preferredSlot = null) => {
    if (!docId || !dateStr) return;
    try {
      setLoadingSlots(true);
      setSlotsError(null);
      const res = await API.get('/api/appointments/availability', {
        params: { doctorId: docId, date: dateStr, _: Date.now() },
      });
      const data = res.data;
      setAvailability(data);

      const slots = data?.slots || [];
      setFormData((prev) => {
        const candidate = preferredSlot || prev.timeSlot;
        const stillAvailable = slots.some((s) => s.time === candidate && s.available);
        if (stillAvailable) {
          return { ...prev, timeSlot: candidate };
        }
        const firstOpen = slots.find((s) => s.available);
        return { ...prev, timeSlot: firstOpen ? firstOpen.time : '' };
      });
    } catch (err) {
      setSlotsError(err.response?.data?.message || 'Unable to verify open slots right now.');
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  useEffect(() => {
    if (doctor) {
      const targetDate = initialDate && initialDate >= todayIST ? initialDate : todayIST;
      setConfirmed(null);
      setError(null);
      setAvailability(null);
      setFormData({
        patientName: user?.fullName || '',
        patientPhone: user?.phone || '',
        patientEmail: user?.email || '',
        patientAge: '',
        patientGender: 'Male',
        appointmentDate: targetDate,
        timeSlot: initialSlot || '',
        symptoms: '',
        consultationType: 'In-Person Clinic Visit',
      });
      loadAvailability(doctor.id, targetDate, initialSlot || null);
    }
  }, [doctor, user, initialDate, initialSlot, todayIST, loadAvailability]);

  const handleDateChange = (nextDate) => {
    setError(null);
    setFormData((prev) => ({ ...prev, appointmentDate: nextDate, timeSlot: '' }));
    if (doctor?.id && nextDate) {
      loadAvailability(doctor.id, nextDate, null);
    }
  };

  const handleCopy = (refCode) => {
    navigator.clipboard.writeText(refCode);
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 2000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const name = formData.patientName.trim();
    const phone = formData.patientPhone.trim();
    const digits = phone.replace(/\D/g, '');

    if (!name || name.length < 2) {
      setError('Please enter the patient’s full name.');
      return;
    }
    if (digits.length < 10) {
      setError('Please enter a valid 10-digit mobile phone number.');
      return;
    }
    const hasAuthToken = Boolean(localStorage.getItem('medpulse_token') || localStorage.getItem('medplus_token'));
    if (!hasAuthToken) {
      setError('Please sign in or register an account before confirming an OPD booking.');
      return;
    }
    if (!formData.appointmentDate || formData.appointmentDate < todayIST) {
      setError('Please choose today or a future appointment date.');
      return;
    }
    if (availability && !availability.doctorAvailableOnDate) {
      setError('The specialist does not hold OPD hours on this date. Please select another date.');
      return;
    }
    if (!formData.timeSlot) {
      setError('Please select an available time slot.');
      return;
    }

    try {
      setSubmitting(true);
      const userDescription = formData.symptoms.trim();
      const payload = {
        doctorId: doctor.id,
        patientName: name,
        patientPhone: phone,
        patientEmail: formData.patientEmail.trim() || null,
        patientAge: formData.patientAge ? parseInt(formData.patientAge, 10) : null,
        patientGender: formData.patientGender,
        appointmentDate: formData.appointmentDate,
        timeSlot: formData.timeSlot,
        symptoms: userDescription
          ? `${formData.consultationType} - ${userDescription}`
          : `${formData.consultationType} - General Specialist Consultation`,
        reasonForVisit: userDescription || `${formData.consultationType} - General Specialist Consultation`,
        description: userDescription || `${formData.consultationType} - General Specialist Consultation`,
      };

      const res = await API.post('/api/appointments', payload);
      const booked = {
        ...res.data,
        symptoms: res.data.symptoms || payload.symptoms,
        reasonForVisit: userDescription || res.data.reasonForVisit || payload.symptoms,
      };
      setConfirmed(booked);
      onBooked?.(booked);
    } catch (err) {
      const status = err.response?.status;
      const apiMsg =
        err.response?.data?.message ||
        (err.response?.data?.errors ? Object.values(err.response.data.errors).join(', ') : null) ||
        'Unable to reserve appointment. Please verify inputs and try again.';

      if (status === 409) {
        setError(apiMsg);
        // Immediately refresh live slot availability so the claimed slot disables in the UI
        loadAvailability(doctor.id, formData.appointmentDate, null);
      } else {
        setError(apiMsg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const slots = availability?.slots || [];
  const hasOpenSlot = slots.some((s) => s.available);

  return (
    <Modal
      open={Boolean(doctor)}
      onClose={() => !submitting && onClose()}
      subtitle="OPD Appointment Reservation"
      title={confirmed ? 'OPD Pass Issued' : `Schedule with ${doctor?.name || ''}`}
      maxWidth={confirmed ? 540 : 640}
    >
      {confirmed ? (
        <div>
          <div
            style={{
              backgroundColor: 'var(--success-light)',
              border: '1px solid var(--success)',
              borderRadius: 'var(--radius-md)',
              padding: 18,
              textAlign: 'center',
              marginBottom: 16,
            }}
          >
            <CheckCircle2 size={28} color="var(--success)" style={{ margin: '0 auto 8px', display: 'block' }} />
            <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--text-main)', marginBottom: 4 }}>
              Consultation Reserved
            </h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>
              {confirmed.confirmationMessage}
            </p>

            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px dashed var(--success)',
                borderRadius: 'var(--radius-sm)',
                padding: '10px 18px',
                display: 'inline-flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <span style={{ fontSize: 10.5, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                OPD Reference Number
              </span>
              <code style={{ fontSize: 18, fontWeight: 700, color: 'var(--success)', letterSpacing: 0.6 }}>
                {confirmed.bookingReference}
              </code>
              <button
                type="button"
                onClick={() => handleCopy(confirmed.bookingReference)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--accent-blue)',
                  fontSize: 12,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  marginTop: 2,
                }}
              >
                {copiedRef ? <Check size={12} color="var(--success)" /> : <Copy size={12} />}
                <span>{copiedRef ? 'Copied' : 'Copy reference'}</span>
              </button>
            </div>
          </div>

          <div
            style={{
              backgroundColor: 'var(--bg-band)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              padding: 14,
              fontSize: 13,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              marginBottom: 16,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ color: 'var(--text-muted)' }}>Specialist:</span>
              <strong style={{ color: 'var(--text-main)' }}>{confirmed.doctorName}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ color: 'var(--text-muted)' }}>Hospital / Clinic:</span>
              <span style={{ color: 'var(--text-main)' }}>
                {confirmed.hospital} ({confirmed.city})
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ color: 'var(--text-muted)' }}>Date & Slot:</span>
              <strong className="mono-code" style={{ color: 'var(--text-main)' }}>
                {confirmed.appointmentDate} · {confirmed.timeSlot}
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ color: 'var(--text-muted)' }}>Patient:</span>
              <span style={{ color: 'var(--text-main)', fontWeight: 600 }}>
                {confirmed.patientName} ({confirmed.patientPhone})
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ color: 'var(--text-muted)' }}>OPD Desk Fee:</span>
              <strong className="mono-code" style={{ color: 'var(--success)' }}>
                ₹{confirmed.consultationFee} (Pay at Desk)
              </strong>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => downloadAppointmentPdf(confirmed)}
              className="btn btn-primary btn-sm"
              style={{ flex: 1, minWidth: 140 }}
            >
              <Download size={14} />
              <span>Download PDF Pass</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn btn-secondary btn-sm"
              style={{ flex: 1, minWidth: 100 }}
            >
              <Printer size={14} />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onViewConsultations?.();
              }}
              className="btn btn-secondary btn-sm"
              style={{ flex: 1, minWidth: 130 }}
            >
              <span>View Consultations</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          {doctor && (
            <div
              style={{
                backgroundColor: 'var(--bg-band)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                padding: '12px 14px',
                marginBottom: 16,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--text-main)' }}>{doctor.name}</div>
                <div style={{ fontSize: 12.5, color: 'var(--accent-blue)', fontWeight: 600, marginTop: 2 }}>
                  {doctor.specialty} · {doctor.hospital}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                  OPD Schedule: {doctor.availableDays || 'Mon – Sat'} · {doctor.availableTimeSlots || 'Regular OPD Hours'}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 11, color: 'var(--text-dim)', textTransform: 'uppercase' }}>Fee</div>
                <div className="mono-code" style={{ fontSize: 16, fontWeight: 700, color: 'var(--primary)' }}>
                  ₹{doctor.consultationFee || 600}
                </div>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              style={{
                backgroundColor: 'var(--danger-light)',
                border: '1px solid var(--danger)',
                borderRadius: 'var(--radius-sm)',
                padding: '10px 12px',
                color: 'var(--danger)',
                fontSize: 12.5,
                marginBottom: 14,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <AlertCircle size={15} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <div style={{ marginBottom: 14 }}>
            <span style={{ display: 'block', fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 6, fontWeight: 700 }}>
              CONSULTATION FORMAT
            </span>
            <div className="modal-form-grid-2" style={{ gap: 8, marginBottom: 0 }}>
              <button
                type="button"
                onClick={() => setFormData((p) => ({ ...p, consultationType: 'In-Person Clinic Visit' }))}
                className={`btn btn-sm ${formData.consultationType === 'In-Person Clinic Visit' ? 'btn-primary' : 'btn-secondary'}`}
              >
                <Building2 size={14} />
                <span>In-Person OPD Visit</span>
              </button>
              <button
                type="button"
                onClick={() => setFormData((p) => ({ ...p, consultationType: 'Telehealth Video Consultation' }))}
                className={`btn btn-sm ${formData.consultationType === 'Telehealth Video Consultation' ? 'btn-primary' : 'btn-secondary'}`}
              >
                <Activity size={14} />
                <span>Telehealth Review</span>
              </button>
            </div>
          </div>

          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 200px' }}>
                <label htmlFor="book-date" style={{ display: 'block', fontSize: 12, color: 'var(--text-main)', marginBottom: 4, fontWeight: 700 }}>
                  Appointment Date (IST) *
                </label>
                <input
                  id="book-date"
                  type="date"
                  min={todayIST}
                  required
                  value={formData.appointmentDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                />
              </div>
              <button
                type="button"
                onClick={() => loadAvailability(doctor?.id, formData.appointmentDate, formData.timeSlot)}
                disabled={loadingSlots}
                className="btn btn-secondary btn-sm"
              >
                <RefreshCw size={13} className={loadingSlots ? 'spin' : ''} />
                <span>{loadingSlots ? 'Checking...' : 'Refresh Slots'}</span>
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: 12, color: 'var(--text-main)', fontWeight: 700 }}>
                Select Available Slot *
              </span>
              {formData.timeSlot && (
                <span className="mono-code" style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 700 }}>
                  Selected: {formData.timeSlot}
                </span>
              )}
            </div>

            {slotsError && (
              <div className="error-banner" style={{ marginBottom: 10 }}>
                <span style={{ fontSize: 12.5 }}>{slotsError}</span>
                <button
                  type="button"
                  onClick={() => loadAvailability(doctor?.id, formData.appointmentDate, formData.timeSlot)}
                  className="btn btn-secondary btn-sm"
                >
                  Retry
                </button>
              </div>
            )}

            {loadingSlots ? (
              <div className="slot-grid">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div key={idx} className="skeleton-shimmer" style={{ height: 35, borderRadius: 'var(--radius-sm)' }} />
                ))}
              </div>
            ) : availability && !availability.doctorAvailableOnDate ? (
              <div
                style={{
                  backgroundColor: 'var(--warning-light)',
                  border: '1px solid var(--warning)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '10px 12px',
                  fontSize: 12.5,
                  color: 'var(--warning)',
                }}
              >
                Doctor does not hold OPD hours on this day ({availability.availableDays}). Choose another date above.
              </div>
            ) : slots.length > 0 ? (
              <>
                <div className="slot-grid" role="radiogroup" aria-label="Available OPD time slots">
                  {slots.map((slot) => {
                    const isSelected = formData.timeSlot === slot.time && slot.available;
                    return (
                      <button
                        key={slot.time}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        disabled={!slot.available}
                        className={`slot-btn ${isSelected ? 'selected' : ''}`}
                        title={
                          slot.available
                            ? `Select ${slot.time}`
                            : slot.reason === 'BOOKED'
                            ? 'Already booked'
                            : slot.reason === 'PAST_TIME'
                            ? 'Past time for today'
                            : 'Unavailable'
                        }
                        onClick={() => setFormData((p) => ({ ...p, timeSlot: slot.time }))}
                      >
                        {slot.time}
                      </button>
                    );
                  })}
                </div>
                {!hasOpenSlot && (
                  <p style={{ fontSize: 12.5, color: 'var(--warning)', marginTop: 8 }}>
                    All OPD slots for {formData.appointmentDate} are booked or elapsed. Please pick another date.
                  </p>
                )}
              </>
            ) : (
              <p style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                No scheduled slots returned for this date.
              </p>
            )}
          </div>

          <div className="modal-form-grid-2">
            <div>
              <label htmlFor="book-name" style={{ display: 'block', fontSize: 12, color: 'var(--text-main)', marginBottom: 4, fontWeight: 700 }}>
                Patient Full Name *
              </label>
              <input
                id="book-name"
                type="text"
                required
                placeholder="e.g. Rameshwar Sharma"
                value={formData.patientName}
                onChange={(e) => setFormData((p) => ({ ...p, patientName: e.target.value }))}
              />
            </div>

            <div>
              <label htmlFor="book-phone" style={{ display: 'block', fontSize: 12, color: 'var(--text-main)', marginBottom: 4, fontWeight: 700 }}>
                Mobile Number *
              </label>
              <input
                id="book-phone"
                type="tel"
                required
                placeholder="+91 98765 43210"
                value={formData.patientPhone}
                onChange={(e) => setFormData((p) => ({ ...p, patientPhone: e.target.value }))}
              />
            </div>
          </div>

          <div className="modal-form-grid-3">
            <div>
              <label htmlFor="book-email" style={{ display: 'block', fontSize: 12, color: 'var(--text-main)', marginBottom: 4, fontWeight: 700 }}>
                Email Address
              </label>
              <input
                id="book-email"
                type="email"
                placeholder="patient@example.com"
                value={formData.patientEmail}
                onChange={(e) => setFormData((p) => ({ ...p, patientEmail: e.target.value }))}
              />
            </div>

            <div>
              <label htmlFor="book-age" style={{ display: 'block', fontSize: 12, color: 'var(--text-main)', marginBottom: 4, fontWeight: 700 }}>
                Age
              </label>
              <input
                id="book-age"
                type="number"
                min="1"
                max="120"
                placeholder="Age"
                value={formData.patientAge}
                onChange={(e) => setFormData((p) => ({ ...p, patientAge: e.target.value }))}
              />
            </div>

            <div>
              <label htmlFor="book-gender" style={{ display: 'block', fontSize: 12, color: 'var(--text-main)', marginBottom: 4, fontWeight: 700 }}>
                Gender
              </label>
              <select
                id="book-gender"
                value={formData.patientGender}
                onChange={(e) => setFormData((p) => ({ ...p, patientGender: e.target.value }))}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div style={{ marginBottom: 16 }}>
            <label htmlFor="book-symptoms" style={{ display: 'block', fontSize: 12, color: 'var(--text-main)', marginBottom: 4, fontWeight: 700 }}>
              Chief Complaint / Symptoms
            </label>
            <textarea
              id="book-symptoms"
              rows={3}
              placeholder="Briefly describe symptoms, prior diagnoses, or reason for visit..."
              value={formData.symptoms}
              onChange={(e) => setFormData((p) => ({ ...p, symptoms: e.target.value }))}
            />
          </div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', borderTop: '1px solid var(--border-subtle)', paddingTop: 14 }}>
            <button type="button" onClick={onClose} className="btn btn-secondary btn-sm">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || loadingSlots || !formData.timeSlot}
              className="btn btn-primary btn-sm"
            >
              <CheckCircle2 size={14} />
              <span>{submitting ? 'Reserving Slot...' : 'Confirm OPD Reservation'}</span>
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};
