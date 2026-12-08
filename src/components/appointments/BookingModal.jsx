import React, { useState, useEffect } from 'react';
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
} from 'lucide-react';
import API from '../../api';
import { Modal } from '../ui/Modal';
import { downloadAppointmentPdf } from '../../utils/downloadPdf';

const TIME_SLOTS = [
  '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
  '12:00 PM', '02:00 PM', '02:30 PM', '03:00 PM', '04:00 PM', '05:00 PM',
];

export const BookingModal = ({ doctor, user, onClose, onBooked, onViewConsultations }) => {
  const todayStr = new Date().toISOString().split('T')[0];

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [confirmed, setConfirmed] = useState(null);
  const [copiedRef, setCopiedRef] = useState(false);

  const [formData, setFormData] = useState({
    patientName: '',
    patientPhone: '',
    patientEmail: '',
    patientAge: '',
    patientGender: 'Male',
    appointmentDate: todayStr,
    timeSlot: '10:00 AM',
    symptoms: '',
    consultationType: 'In-Person Clinic Visit',
  });

  useEffect(() => {
    if (doctor) {
      setConfirmed(null);
      setError(null);
      setFormData({
        patientName: user?.fullName || '',
        patientPhone: user?.phone || '',
        patientEmail: user?.email || '',
        patientAge: '',
        patientGender: 'Male',
        appointmentDate: todayStr,
        timeSlot: '10:00 AM',
        symptoms: '',
        consultationType: 'In-Person Clinic Visit',
      });
    }
  }, [doctor, user, todayStr]);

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
    if (!formData.appointmentDate || formData.appointmentDate < todayStr) {
      setError('Please choose today or a future appointment date.');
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
      const apiMsg = err.response?.data?.message
        || (err.response?.data?.errors ? Object.values(err.response.data.errors).join(', ') : null)
        || 'Unable to reserve appointment. Please verify inputs and try again.';
      setError(apiMsg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(doctor)}
      onClose={() => !submitting && onClose()}
      subtitle="OPD Appointment Reservation"
      title={confirmed ? 'Consultation Confirmed' : `Book with ${doctor?.name || ''}`}
      maxWidth={confirmed ? 520 : 580}
    >
      {confirmed ? (
        <div>
          <div
            style={{
              backgroundColor: 'var(--success-light)',
              border: '1px solid var(--success)',
              borderRadius: 12,
              padding: 18,
              textAlign: 'center',
              marginBottom: 16,
            }}
          >
            <CheckCircle2 size={32} color="var(--success)" style={{ margin: '0 auto 8px', display: 'block' }} />
            <h3 style={{ fontSize: 17, fontWeight: 800, color: 'var(--text-main)', marginBottom: 4 }}>
              Appointment Pass Issued
            </h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>
              {confirmed.confirmationMessage}
            </p>

            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px dashed var(--success)',
                borderRadius: 10,
                padding: '10px 16px',
                display: 'inline-flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <span style={{ fontSize: 10.5, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Booking Reference
              </span>
              <code style={{ fontSize: 18, fontWeight: 800, color: 'var(--success)', letterSpacing: 0.6 }}>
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
              backgroundColor: 'var(--bg-muted)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: 14,
              fontSize: 13,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              marginBottom: 16,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ color: 'var(--text-muted)' }}>Doctor:</span>
              <strong style={{ color: 'var(--text-main)' }}>{confirmed.doctorName}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ color: 'var(--text-muted)' }}>Medical Center:</span>
              <span style={{ color: 'var(--text-main)' }}>{confirmed.hospital} ({confirmed.city})</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ color: 'var(--text-muted)' }}>Date & Slot:</span>
              <strong style={{ color: 'var(--text-main)' }}>{confirmed.appointmentDate} at {confirmed.timeSlot}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ color: 'var(--text-muted)' }}>Patient:</span>
              <span style={{ color: 'var(--text-main)', fontWeight: 600 }}>{confirmed.patientName} ({confirmed.patientPhone})</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ color: 'var(--text-muted)' }}>OPD Fee:</span>
              <strong style={{ color: 'var(--success)' }}>₹{confirmed.consultationFee} (Pay at Desk)</strong>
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
              <span>Consultations</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          {doctor && (
            <div
              style={{
                backgroundColor: 'var(--bg-muted)',
                border: '1px solid var(--border)',
                borderRadius: 10,
                padding: 12,
                marginBottom: 16,
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>{doctor.name}</div>
              <div style={{ fontSize: 12.5, color: 'var(--accent-blue)', fontWeight: 600, marginTop: 2 }}>
                {doctor.specialty} • {doctor.hospital}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                Fee: ₹{doctor.consultationFee || 600} • {doctor.availableTimeSlots || 'Regular OPD Hours'}
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              style={{
                backgroundColor: 'var(--danger-light)',
                border: '1px solid var(--danger)',
                borderRadius: 8,
                padding: '9px 12px',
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

          <div className="modal-form-grid-2">
            <div>
              <label htmlFor="book-date" style={{ display: 'block', fontSize: 12, color: 'var(--text-main)', marginBottom: 4, fontWeight: 700 }}>
                Appointment Date *
              </label>
              <input
                id="book-date"
                type="date"
                min={todayStr}
                required
                value={formData.appointmentDate}
                onChange={(e) => setFormData((p) => ({ ...p, appointmentDate: e.target.value }))}
              />
            </div>

            <div>
              <label htmlFor="book-slot" style={{ display: 'block', fontSize: 12, color: 'var(--text-main)', marginBottom: 4, fontWeight: 700 }}>
                Time Slot *
              </label>
              <select
                id="book-slot"
                value={formData.timeSlot}
                onChange={(e) => setFormData((p) => ({ ...p, timeSlot: e.target.value }))}
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>{slot}</option>
                ))}
              </select>
            </div>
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
            <button type="submit" disabled={submitting} className="btn btn-primary btn-sm">
              <CheckCircle2 size={14} />
              <span>{submitting ? 'Reserving Slot...' : 'Confirm Booking'}</span>
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};
