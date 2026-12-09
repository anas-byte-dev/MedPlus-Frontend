import React from 'react';
import { Building2, MapPin, Star, Users, Stethoscope, ArrowUpRight, Calendar } from 'lucide-react';

const getHospitalMonogram = (name = '') => {
  const words = name.replace(/[^A-Za-z0-9\s]/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'HC';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

export const HospitalCard = ({ hospital, onViewHospital, onFilterDoctors }) => {
  const locationLabel = [
    hospital.cities.join(', '),
    hospital.state,
    hospital.country,
  ].filter(Boolean).join(' · ');

  const feeLabel = hospital.minFee === hospital.maxFee
    ? `₹${hospital.minFee}`
    : `₹${hospital.minFee} – ₹${hospital.maxFee}`;

  return (
    <article className="doctor-row" aria-label={hospital.name}>
      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', minWidth: 0 }}>
        <div
          aria-hidden="true"
          style={{
            width: 48,
            height: 48,
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--bg-muted)',
            border: '1.5px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--primary)',
            fontFamily: 'var(--font-display)',
            fontWeight: 700,
            fontSize: 15,
            flexShrink: 0,
          }}
        >
          {getHospitalMonogram(hospital.name)}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)', margin: 0, lineHeight: 1.3 }}>
              {hospital.name}
            </h2>
            {hospital.avgRating != null && (
              <span
                className="badge badge-amber"
                title="Average specialist rating at this facility"
              >
                <Star size={12} fill="currentColor" aria-hidden="true" />
                <span>{hospital.avgRating.toFixed(1)}</span>
                {hospital.totalReviews > 0 && <span>({hospital.totalReviews})</span>}
              </span>
            )}
            <span className="badge badge-blue">
              <Users size={11} aria-hidden="true" />
              <span>{hospital.doctorCount} {hospital.doctorCount === 1 ? 'Specialist' : 'Specialists'}</span>
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '6px 16px',
              fontSize: 12.5,
              color: 'var(--text-muted)',
              marginBottom: 8,
            }}
          >
            {locationLabel && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--text-secondary)', fontWeight: 500 }}>
                <MapPin size={13} color="var(--accent-blue)" style={{ flexShrink: 0 }} />
                <span>{locationLabel}</span>
              </span>
            )}
            {hospital.availableDaysSummary && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Calendar size={13} color="var(--text-dim)" style={{ flexShrink: 0 }} />
                <span>{hospital.availableDaysSummary}</span>
              </span>
            )}
            {hospital.primaryAddress && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Building2 size={13} color="var(--text-dim)" style={{ flexShrink: 0 }} />
                <span>{hospital.primaryAddress}</span>
              </span>
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <span style={{ fontSize: 11.5, color: 'var(--text-dim)', fontWeight: 600 }}>Specialties:</span>
            {hospital.specialties.slice(0, 4).map((spec) => (
              <span key={spec} className="badge badge-secondary" style={{ fontSize: 11 }}>
                {spec}
              </span>
            ))}
            {hospital.specialties.length > 4 && (
              <span style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>
                +{hospital.specialties.length - 4} more
              </span>
            )}
          </div>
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
            OPD Fee Range
          </div>
          <div className="mono-code" style={{ fontSize: 16.5, fontWeight: 700, color: 'var(--text-main)' }}>
            {feeLabel}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={() => onViewHospital(hospital)}
            className="btn btn-secondary btn-sm"
          >
            <span>Facility Details</span>
            <ArrowUpRight size={13} />
          </button>
          <button
            type="button"
            onClick={() => onFilterDoctors(hospital.name)}
            className="btn btn-primary btn-sm"
          >
            <Stethoscope size={13} />
            <span>View Doctors</span>
          </button>
        </div>
      </div>
    </article>
  );
};
