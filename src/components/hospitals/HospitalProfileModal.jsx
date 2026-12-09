import React from 'react';
import { MapPin, Star, Stethoscope, Calendar, Clock, ArrowRight } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { AvatarBox } from '../ui/AvatarBox';

export const HospitalProfileModal = ({ hospital, onClose, onViewDoctor, onBookDoctor, onFilterAllDoctors }) => {
  if (!hospital) return null;

  const locationLabel = [hospital.cities.join(', '), hospital.state, hospital.country].filter(Boolean).join(' · ');

  return (
    <Modal
      open={Boolean(hospital)}
      onClose={onClose}
      subtitle="Hospital & Specialist Roster"
      title={hospital.name}
      maxWidth={720}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 12,
            backgroundColor: 'var(--bg-band)',
            border: '1.5px solid var(--border)',
            borderRadius: 'var(--radius-md)',
            padding: 14,
          }}
        >
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 4 }}>
              Location
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600 }}>
              <MapPin size={14} color="var(--accent-blue)" />
              <span>{locationLabel || 'India'}</span>
            </div>
            {hospital.primaryAddress && (
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{hospital.primaryAddress}</div>
            )}
          </div>

          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 4 }}>
              Specialist Rating
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 700 }}>
              <Star size={14} color="var(--warning)" fill="currentColor" />
              <span>{hospital.avgRating != null ? hospital.avgRating.toFixed(1) : 'N/A'}</span>
              <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>
                ({hospital.totalReviews} reviews)
              </span>
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
              {hospital.doctorCount} registered OPD specialists
            </div>
          </div>

          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 4 }}>
              OPD Consultation Fee
            </div>
            <div className="mono-code" style={{ fontSize: 16, fontWeight: 700, color: 'var(--primary)' }}>
              {hospital.minFee === hospital.maxFee
                ? `₹${hospital.minFee}`
                : `₹${hospital.minFee} – ₹${hospital.maxFee}`}
            </div>
            {hospital.availableDaysSummary && (
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{hospital.availableDaysSummary}</div>
            )}
          </div>
        </div>

        <div>
          <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8 }}>
            Available Clinical Departments ({hospital.specialties.length})
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {hospital.specialties.map((spec) => (
              <span key={spec} className="badge badge-blue">{spec}</span>
            ))}
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 10, flexWrap: 'wrap' }}>
            <h3 style={{ fontSize: 14.5, fontWeight: 700, margin: 0 }}>
              Physicians Practicing Here ({hospital.doctors.length})
            </h3>
            <button
              type="button"
              onClick={() => {
                onClose();
                onFilterAllDoctors(hospital.name);
              }}
              className="btn btn-secondary btn-sm"
            >
              <Stethoscope size={13} />
              <span>Filter Directory to Hospital</span>
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 310, overflowY: 'auto' }}>
            {hospital.doctors.map((doc) => (
              <div
                key={doc.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1.5px solid var(--border)',
                  backgroundColor: 'var(--bg-surface)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: '1 1 260px' }}>
                  <AvatarBox src={doc.imageUrl} name={doc.name} size={38} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--text-main)' }}>
                      {doc.name}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {doc.specialty} {doc.qualifications ? `· ${doc.qualifications}` : ''}
                    </div>
                    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: 11.5, color: 'var(--text-muted)', marginTop: 3 }}>
                      <span><Calendar size={11} style={{ display: 'inline', verticalAlign: '-1px', marginRight: 3 }} />{doc.availableDays || 'Mon – Sat'}</span>
                      <span><Clock size={11} style={{ display: 'inline', verticalAlign: '-1px', marginRight: 3 }} />{doc.availableTimeSlots || 'OPD Hours'}</span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="mono-code" style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--primary)' }}>
                    ₹{doc.consultationFee || 600}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onViewDoctor(doc);
                    }}
                    className="btn btn-secondary btn-sm"
                  >
                    Slots
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onBookDoctor(doc);
                    }}
                    className="btn btn-primary btn-sm"
                  >
                    <span>Book</span>
                    <ArrowRight size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
};
