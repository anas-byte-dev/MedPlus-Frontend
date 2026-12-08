import React from 'react';
import { Search, X } from 'lucide-react';

export const DoctorFilters = ({
  searchQuery,
  setSearchQuery,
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
  return (
    <section
      className="surface-card"
      aria-label="Filter specialists"
      style={{ padding: 16, marginBottom: 20 }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ flex: '1 1 280px', position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 12, pointerEvents: 'none' }} />
            <input
              type="search"
              aria-label="Search specialists"
              placeholder="Search by doctor name, specialty, qualification, hospital, or city..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: 36, paddingRight: searchQuery ? 34 : 12 }}
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: 10,
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  display: 'flex',
                }}
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div className="pill-scroll-bar" role="group" aria-label="Filter by city">
            <span style={{ fontSize: 12, color: 'var(--text-muted)', marginRight: 4, fontWeight: 600, flexShrink: 0 }}>
              Location:
            </span>
            <button
              type="button"
              onClick={() => setSelectedCity('')}
              className={`btn btn-sm ${selectedCity === '' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ borderRadius: 999, padding: '5px 12px', fontSize: 12 }}
            >
              All ({totalDoctors})
            </button>
            {cities.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => setSelectedCity(city)}
                className={`btn btn-sm ${selectedCity === city ? 'btn-primary' : 'btn-secondary'}`}
                style={{ borderRadius: 999, padding: '5px 12px', fontSize: 12 }}
              >
                {city} {cityCounts?.[city] != null ? `(${cityCounts[city]})` : ''}
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: 10,
            alignItems: 'end',
            paddingTop: 10,
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <div>
            <label htmlFor="filter-hospital" style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)', marginBottom: 4, fontWeight: 700 }}>
              HOSPITAL / CLINIC
            </label>
            <select
              id="filter-hospital"
              value={selectedHospital}
              onChange={(e) => setSelectedHospital(e.target.value)}
            >
              <option value="">All Hospitals & Clinics</option>
              {hospitals.map((h) => (
                <option key={h} value={h}>{h}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-specialty" style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)', marginBottom: 4, fontWeight: 700 }}>
              SPECIALTY / DEPARTMENT
            </label>
            <select
              id="filter-specialty"
              value={selectedSpecialty}
              onChange={(e) => setSelectedSpecialty(e.target.value)}
            >
              <option value="">All Specialties</option>
              {specialties.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-sort" style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)', marginBottom: 4, fontWeight: 700 }}>
              SORT BY
            </label>
            <select
              id="filter-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="recommended">Recommended (Rating & Experience)</option>
              <option value="experience">Most Experienced</option>
              <option value="fee-asc">Consultation Fee: Low to High</option>
              <option value="fee-desc">Consultation Fee: High to Low</option>
              <option value="name">Name (A–Z)</option>
            </select>
          </div>

          {hasActiveFilters && (
            <div>
              <button
                type="button"
                onClick={onClearFilters}
                className="btn btn-secondary btn-sm"
                style={{ width: '100%', padding: '9px 12px', color: 'var(--danger)' }}
              >
                <X size={14} />
                <span>Reset Filters</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
