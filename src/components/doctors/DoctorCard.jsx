import React from 'react';
import { Building2, MapPin, Clock, Calendar, ShieldCheck, ArrowUpRight, Star } from 'lucide-react';

const getInitials = (name = '') => {
  const cleaned = name.replace(/^(Dr\.|Prof\.\s*\(Dr\.\))\s*/i, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const DoctorCard = ({ doctor, onViewProfile, onBook }) => {
  const note = doctor.verificationNote || doctor.institutionalNotes;

  return (
    <article className="doctor-row" aria-label={doctor.name}>
      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', minWidth: 0 }}>
        <div
          aria-hidden="true"
          style={{
            width: 48,
            height: 48,
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--bg-muted)',
            border: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--primary)',
            fontFamily: 'var(--font-display)',
            fontWeight: 700,
            fontSize: 16,
            flexShrink: 0,
          }}
        >
          {getInitials(doctor.name)}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)', margin: 0, lineHeight: 1.3 }}>
              {doctor.name}
            </h2>
            {doctor.verified !== false && (
              <span
                title="Verified specialist"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  fontSize: 11,
                  fontWeight: 600,
                  color: 'var(--success)',
                }}
              >
                <ShieldCheck size={14} aria-hidden="true" />
                Verified
              </span>
            )}
            <span className="badge badge-blue">{doctor.specialty}</span>
            <span className="badge badge-secondary">{doctor.city}</span>
            {doctor.rating != null && (
              <span className="badge badge-amber" title="Specialist rating">
                <Star size={11} fill="currentColor" aria-hidden="true" />
                <span>{Number(doctor.rating).toFixed(1)}</span>
                {doctor.reviewCount > 0 && <span>({doctor.reviewCount})</span>}
              </span>
            )}
          </div>

          <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 8px', lineHeight: 1.45 }}>
            {doctor.designation ? `${doctor.designation} · ` : ''}
            {doctor.qualifications || 'Registered Clinical Specialist'}
            {doctor.experienceYears ? ` · ${doctor.experienceYears} years experience` : ''}
          </p>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '6px 18px',
              fontSize: 12.5,
              color: 'var(--text-muted)',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--text-main)', fontWeight: 500 }}>
              <Building2 size={13} color="var(--accent-blue)" style={{ flexShrink: 0 }} />
              <span>{doctor.hospital}</span>
            </span>
            {doctor.address && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <MapPin size={13} color="var(--text-dim)" style={{ flexShrink: 0 }} />
                <span>{doctor.address}</span>
              </span>
            )}
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Calendar size={13} color="var(--text-dim)" style={{ flexShrink: 0 }} />
              <span>{doctor.availableDays || 'Mon – Sat'}</span>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Clock size={13} color="var(--text-dim)" style={{ flexShrink: 0 }} />
              <span>{doctor.availableTimeSlots || 'Regular OPD Hours'}</span>
            </span>
          </div>

          {note && (
            <p style={{ fontSize: 11.5, color: 'var(--text-dim)', margin: '6px 0 0', lineHeight: 1.4 }}>
              {note}
            </p>
          )}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 10,
          flexShrink: 0,
        }}
      >
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 11, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            OPD Consultation Fee
          </div>
          <div
            className="mono-code"
            style={{ fontSize: 17, fontWeight: 700, color: 'var(--text-main)' }}
          >
            ₹{doctor.consultationFee || 600}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {onViewProfile && (
            <button
              type="button"
              onClick={() => onViewProfile(doctor)}
              className="btn btn-secondary btn-sm"
            >
              <span>View Profile</span>
              <ArrowUpRight size={13} />
            </button>
          )}
          <button
            type="button"
            onClick={() => onBook(doctor)}
            className="btn btn-primary btn-sm"
          >
            <Calendar size={13} />
            <span>Book Slot</span>
          </button>
        </div>
      </div>
    </article>
  );
};
