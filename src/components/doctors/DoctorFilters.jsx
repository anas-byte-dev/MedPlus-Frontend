import React, { useState } from 'react';
import { SlidersHorizontal, RotateCcw, ChevronDown, ChevronUp } from 'lucide-react';

export const DoctorFilters = ({
  selectedCity,
  setSelectedCity,
  selectedHospital,
  setSelectedHospital,
  selectedSpecialty,
  setSelectedSpecialty,
  sortBy,
  setSortBy,
  cities,
  cityCounts,
  totalDoctors,
  hospitals,
  specialties,
  hasActiveFilters,
  onClearFilters,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const filterControls = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: 'var(--text-muted)',
            marginBottom: 8,
          }}
        >
          City / OPD Network
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }} role="radiogroup" aria-label="Filter by city">
          <button
            type="button"
            role="radio"
            aria-checked={selectedCity === ''}
            onClick={() => setSelectedCity('')}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              width: '100%',
              padding: '7px 10px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid',
              borderColor: selectedCity === '' ? 'var(--primary)' : 'transparent',
              backgroundColor: selectedCity === '' ? 'var(--accent-blue-light)' : 'transparent',
              color: selectedCity === '' ? 'var(--accent-blue)' : 'var(--text-secondary)',
              fontSize: 13,
              fontWeight: selectedCity === '' ? 700 : 500,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <span>All Locations</span>
            <span className="mono-code" style={{ fontSize: 11.5 }}>{totalDoctors}</span>
          </button>

          {cities.map((city) => {
            const active = selectedCity === city;
            return (
              <button
                key={city}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setSelectedCity(city)}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  width: '100%',
                  padding: '7px 10px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid',
                  borderColor: active ? 'var(--primary)' : 'transparent',
                  backgroundColor: active ? 'var(--accent-blue-light)' : 'transparent',
                  color: active ? 'var(--accent-blue)' : 'var(--text-secondary)',
                  fontSize: 13,
                  fontWeight: active ? 700 : 500,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <span>{city}</span>
                {cityCounts?.[city] != null && (
                  <span className="mono-code" style={{ fontSize: 11.5 }}>{cityCounts[city]}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 14 }}>
        <label
          htmlFor="filter-specialty"
          style={{
            display: 'block',
            fontSize: 11,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: 'var(--text-muted)',
            marginBottom: 6,
          }}
        >
          Medical Specialty
        </label>
        <select
          id="filter-specialty"
          value={selectedSpecialty}
          onChange={(e) => setSelectedSpecialty(e.target.value)}
        >
          <option value="">All Specialties ({specialties.length})</option>
          {specialties.map((spec) => (
            <option key={spec} value={spec}>
              {spec}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="filter-hospital"
          style={{
            display: 'block',
            fontSize: 11,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: 'var(--text-muted)',
            marginBottom: 6,
          }}
        >
          Hospital or Clinic
        </label>
        <select
          id="filter-hospital"
          value={selectedHospital}
          onChange={(e) => setSelectedHospital(e.target.value)}
        >
          <option value="">All Hospitals ({hospitals.length})</option>
          {hospitals.map((hosp) => (
            <option key={hosp} value={hosp}>
              {hosp}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="filter-sort"
          style={{
            display: 'block',
            fontSize: 11,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: 'var(--text-muted)',
            marginBottom: 6,
          }}
        >
          Order Directory By
        </label>
        <select id="filter-sort" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="experience">Seniority (Most Experienced)</option>
          <option value="fee-asc">Consultation Fee: Low to High</option>
          <option value="fee-desc">Consultation Fee: High to Low</option>
          <option value="name">Doctor Name (A–Z)</option>
        </select>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={onClearFilters}
          className="btn btn-secondary btn-sm"
          style={{ width: '100%' }}
        >
          <RotateCcw size={13} />
          <span>Reset All Filters</span>
        </button>
      )}
    </div>
  );

  return (
    <aside className="filter-rail" aria-label="Directory filters">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: 13.5, color: 'var(--text-main)' }}>
          <SlidersHorizontal size={15} color="var(--accent-blue)" />
          <span>Refine Specialists</span>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm mobile-only"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
        >
          <span>{mobileOpen ? 'Hide' : 'Filters'}</span>
          {mobileOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      <div className="desktop-only" style={{ flexDirection: 'column', gap: 16 }}>
        {filterControls}
      </div>

      {mobileOpen && (
        <div className="mobile-only" style={{ flexDirection: 'column', gap: 16 }}>
          {filterControls}
        </div>
      )}
    </aside>
  );
};
