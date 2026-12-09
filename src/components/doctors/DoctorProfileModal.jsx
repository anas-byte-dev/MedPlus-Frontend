import React, { useState, useEffect, useCallback } from 'react';
import {
  Building2,
  MapPin,
  Calendar,
  Clock,
  ShieldCheck,
  Award,
  RefreshCw,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import API from '../../api';
import { Modal } from '../ui/Modal';
import { AvatarBox } from '../ui/AvatarBox';

export const getTodayIST = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

export const DoctorProfileModal = ({ doctor, onClose, onBookSlot }) => {
  const todayIST = getTodayIST();
  const [selectedDate, setSelectedDate] = useState(todayIST);
  const [availability, setAvailability] = useState(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState(null);

  const loadAvailability = useCallback(async (docId, dateStr) => {
    if (!docId || !dateStr) return;
    try {
      setLoadingSlots(true);
      setSlotsError(null);
      const res = await API.get('/api/appointments/availability', {
        params: { doctorId: docId, date: dateStr, _: Date.now() },
      });
      setAvailability(res.data);
    } catch (err) {
      setSlotsError(err.response?.data?.message || 'Unable to load live slot availability for this date.');
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  useEffect(() => {
    if (doctor?.id) {
      setSelectedDate(todayIST);
      loadAvailability(doctor.id, todayIST);
    }
  }, [doctor?.id, todayIST, loadAvailability]);

  const handleDateChange = (nextDate) => {
    setSelectedDate(nextDate);
    if (doctor?.id && nextDate) {
      loadAvailability(doctor.id, nextDate);
    }
  };

  const slots = availability?.slots || [];
  const openCount = slots.filter((s) => s.available).length;

  return (
    <Modal
      open={Boolean(doctor)}
      onClose={onClose}
      subtitle="Specialist Profile & Live OPD Schedule"
      title={doctor?.name || ''}
      maxWidth={680}
    >
      {doctor && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: 14,
              flexWrap: 'wrap',
              paddingBottom: 14,
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <AvatarBox src={doctor.imageUrl} name={doctor.name} size={56} />
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                  <span className="badge badge-blue">{doctor.specialty}</span>
                  <span className="badge badge-secondary">{doctor.city}</span>
                  {doctor.verified !== false && (
                    <span className="badge badge-emerald">
                      <ShieldCheck size={12} />
                      <span>Verified Physician</span>
                    </span>
                  )}
                </div>
                {doctor.designation && (
                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                    {doctor.designation}
                  </div>
                )}
                <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
                  <Award size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 5 }} />
                  {doctor.qualifications || 'Certified Clinical Specialist'}
                  {doctor.experienceYears ? ` · ${doctor.experienceYears} years clinical experience` : ''}
                </div>
              </div>
            </div>

            <div
              style={{
                backgroundColor: 'var(--bg-band)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                padding: '10px 14px',
                textAlign: 'right',
              }}
            >
              <div style={{ fontSize: 11, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Consultation Fee
              </div>
              <div className="mono-code" style={{ fontSize: 20, fontWeight: 700, color: 'var(--primary)' }}>
                ₹{doctor.consultationFee || 600}
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 12,
              backgroundColor: 'var(--bg-band)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              padding: 14,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>
                Practice Location
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>
                <Building2 size={14} color="var(--accent-blue)" />
                <span>{doctor.hospital}</span>
              </div>
              {doctor.address && (
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                  <MapPin size={14} color="var(--text-dim)" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{doctor.address}</span>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>
                OPD Consulting Hours
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-main)', fontWeight: 600 }}>
                <Calendar size={14} color="var(--accent-blue)" />
                <span>{doctor.availableDays || 'Mon – Sat'}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                <Clock size={14} color="var(--text-dim)" />
                <span>{doctor.availableTimeSlots || '10:00 AM – 05:00 PM'}</span>
              </div>
            </div>
          </div>

          {(doctor.verificationNote || doctor.institutionalNotes) && (
            <p style={{ fontSize: 12.5, color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
              <strong>Clinical Note:</strong> {doctor.verificationNote || doctor.institutionalNotes}
            </p>
          )}

          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 14.5 }}>Check Live Slot Availability</h3>
                <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--text-muted)' }}>
                  {loadingSlots
                    ? 'Checking booked appointments on server...'
                    : availability
                    ? `${openCount} of ${slots.length} slots open (${availability.timezone || 'Asia/Kolkata'})`
                    : 'Select a date to view real-time OPD slots'}
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="date"
                  aria-label="Check availability date"
                  min={todayIST}
                  value={selectedDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                  style={{ width: 'auto' }}
                />
                <button
                  type="button"
                  onClick={() => loadAvailability(doctor.id, selectedDate)}
                  disabled={loadingSlots}
                  className="icon-btn"
                  title="Refresh slot availability"
                  aria-label="Refresh slot availability"
                >
                  <RefreshCw size={14} className={loadingSlots ? 'spin' : ''} />
                </button>
              </div>
            </div>

            {slotsError && (
              <div className="error-banner" style={{ marginBottom: 12 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
                  <AlertCircle size={15} />
                  {slotsError}
                </span>
                <button type="button" onClick={() => loadAvailability(doctor.id, selectedDate)} className="btn btn-secondary btn-sm">
                  Retry
                </button>
              </div>
            )}

            {loadingSlots ? (
              <div className="slot-grid">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div key={idx} className="skeleton-shimmer" style={{ height: 36, borderRadius: 'var(--radius-sm)' }} />
                ))}
              </div>
            ) : availability && !availability.doctorAvailableOnDate ? (
              <div
                style={{
                  backgroundColor: 'var(--warning-light)',
                  border: '1px solid var(--warning)',
                  borderRadius: 'var(--radius-md)',
                  padding: '12px 14px',
                  fontSize: 13,
                  color: 'var(--warning)',
                }}
              >
                Dr. {doctor.name.replace(/^Dr\.\s*/i, '')} does not hold OPD hours on this day ({availability.availableDays}). Please pick another date.
              </div>
            ) : (
              <div className="slot-grid">
                {slots.map((slot) => (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.available}
                    className="slot-btn"
                    title={
                      slot.available
                        ? `Book ${slot.time}`
                        : slot.reason === 'BOOKED'
                        ? 'Already booked'
                        : slot.reason === 'PAST_TIME'
                        ? 'Time already passed'
                        : 'Unavailable'
                    }
                    onClick={() => onBookSlot(doctor, selectedDate, slot.time)}
                  >
                    {slot.time}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingTop: 12, borderTop: '1px solid var(--border-subtle)', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>
              Click any open slot above or continue to choose a date in the booking form.
            </span>
            <button
              type="button"
              onClick={() => onBookSlot(doctor, selectedDate, null)}
              className="btn btn-primary btn-sm"
            >
              <span>Proceed to Booking</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
};
