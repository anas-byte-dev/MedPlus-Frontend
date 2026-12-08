import React from 'react';
import { Building2, MapPin, Clock, Calendar, ShieldCheck, Info } from 'lucide-react';

const getInitials = (name = '') => {
  const cleaned = name.replace(/^(Dr\.|Prof\.\s*\(Dr\.\))\s*/i, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const DoctorCard = ({ doctor, onBook }) => {
  const note = doctor.verificationNote || doctor.institutionalNotes;

  return (
    <article className="doctor-card">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <span
            className="badge badge-blue"
            style={{ maxWidth: '68%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            title={doctor.specialty}
          >
            {doctor.specialty}
          </span>
          <span className="badge badge-secondary">{doctor.city}</span>
        </div>

        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <div
            aria-hidden="true"
            style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              backgroundColor: 'var(--bg-muted)',
              border: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--primary)',
              fontWeight: 800,
              fontSize: 14,
              flexShrink: 0,
            }}
          >
            {getInitials(doctor.name)}
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <h2 style={{ fontSize: 15.5, fontWeight: 700, color: 'var(--text-main)', lineHeight: 1.3, margin: 0 }}>
                {doctor.name}
              </h2>
              {doctor.verified !== false && (
                <ShieldCheck size={15} color="var(--success)" aria-label="Verified Specialist" style={{ flexShrink: 0 }} />
              )}
            </div>
            {doctor.designation && (
              <p style={{ fontSize: 12, color: 'var(--accent-blue)', fontWeight: 600, margin: '2px 0 0' }}>
                {doctor.designation}
              </p>
            )}
            <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '2px 0 0' }}>
              {doctor.qualifications || 'Certified Clinical Specialist'}
              {doctor.experienceYears ? ` • ${doctor.experienceYears} yrs exp` : ''}
            </p>
          </div>
        </div>

        <div
          style={{
            backgroundColor: 'var(--bg-muted)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 10,
            padding: '10px 12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <Building2 size={13} color="var(--accent-blue)" style={{ flexShrink: 0 }} />
            <span
              style={{
                fontSize: 12.5,
                fontWeight: 700,
                color: 'var(--text-main)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {doctor.hospital}
            </span>
          </div>
          {doctor.address && (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
              <MapPin size={13} color="var(--text-dim)" style={{ flexShrink: 0, marginTop: 2 }} />
              <span style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                {doctor.address}
              </span>
            </div>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            fontSize: 12,
            color: 'var(--text-secondary)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
            <Clock size={13} color="var(--warning)" style={{ flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {doctor.availableDays || 'Mon - Sat'} • {doctor.availableTimeSlots || 'OPD Hours'}
            </span>
          </div>
          <div style={{ fontWeight: 700, color: 'var(--success)', fontSize: 14, flexShrink: 0 }}>
            ₹{doctor.consultationFee || 600}
          </div>
        </div>

        {note && (
          <div
            style={{
              backgroundColor: 'var(--warning-light)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              padding: '6px 10px',
              fontSize: 11,
              color: 'var(--warning)',
              lineHeight: 1.4,
              display: 'flex',
              gap: 6,
            }}
          >
            <Info size={13} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{note}</span>
          </div>
        )}
      </div>

      <div style={{ paddingTop: 10, borderTop: '1px solid var(--border-subtle)' }}>
        <button
          type="button"
          onClick={() => onBook(doctor)}
          className="btn btn-primary btn-sm"
          style={{ width: '100%', padding: '9px 12px', fontSize: 13 }}
        >
          <Calendar size={14} />
          <span>Book OPD Appointment</span>
        </button>
      </div>
    </article>
  );
};
