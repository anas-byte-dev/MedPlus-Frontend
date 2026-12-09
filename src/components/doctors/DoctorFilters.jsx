import React, { useState } from 'react';
import { SlidersHorizontal, RotateCcw, ChevronDown, ChevronUp, LocateFixed, Loader2 } from 'lucide-react';

export const DoctorFilters = ({
  listingMode = 'directory',
  selectedCountry,
  setSelectedCountry,
  selectedState,
  setSelectedState,
  selectedCity,
  setSelectedCity,
  selectedHospital,
  setSelectedHospital,
  selectedSpecialty,
  setSelectedSpecialty,
  minRating,
  setMinRating,
  maxFee,
  setMaxFee,
  minExperience,
  setMinExperience,
  availabilityDay,
  setAvailabilityDay,
  sortBy,
  setSortBy,
  countries,
  states,
  cities,
  cityCounts,
  hospitals,
  specialties,
  hasActiveFilters,
  onClearFilters,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [locNotice, setLocNotice] = useState('');

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setLocNotice('Browser geolocation is unavailable.');
      return;
    }
    setDetectingLoc(true);
    setLocNotice('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
          );
          if (!res.ok) throw new Error('Reverse geocode error');
          const geo = await res.json();
          const detectedCountry = geo.countryName || '';
          const detectedState = geo.principalSubdivision || '';
          const detectedCity = geo.city || geo.locality || '';

          const matchCountry = countries.find((c) => c.toLowerCase() === detectedCountry.toLowerCase()) || '';
          if (matchCountry) {
            setSelectedCountry(matchCountry);
          }
          if (detectedState) {
            setSelectedState(detectedState);
          }
          if (detectedCity) {
            setSelectedCity(detectedCity);
          }
          setLocNotice(
            [detectedCity, detectedState, detectedCountry].filter(Boolean).join(', ') || 'Location detected.'
          );
        } catch {
          setLocNotice('Unable to resolve live GPS location. Choose Country, State, and City manually.');
        } finally {
          setDetectingLoc(false);
        }
      },
      () => {
        setLocNotice('Location permission denied.');
        setDetectingLoc(false);
      },
      { timeout: 10000 }
    );
  };

  const filterControls = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: 'var(--text-muted)',
            }}
          >
            Location Cascade
          </span>
          <button
            type="button"
            onClick={handleDetectLocation}
            disabled={detectingLoc}
            className="btn btn-secondary btn-sm"
            style={{ padding: '3px 8px', fontSize: 11 }}
          >
            {detectingLoc ? <Loader2 size={11} className="spin" /> : <LocateFixed size={11} />}
            <span>{detectingLoc ? 'Detecting' : 'Live GPS'}</span>
          </button>
        </div>

        {locNotice && (
          <div style={{ fontSize: 11.5, color: 'var(--accent-blue)', fontWeight: 600 }}>
            Detected: {locNotice}
          </div>
        )}

        <div>
          <label
            htmlFor="filter-country"
            style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 4 }}
          >
            1. Country
          </label>
          <select
            id="filter-country"
            value={selectedCountry}
            onChange={(e) => {
              setSelectedCountry(e.target.value);
              setSelectedState('');
              setSelectedCity('');
            }}
          >
            <option value="">All Countries ({countries.length})</option>
            {countries.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-state"
            style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 4 }}
          >
            2. State / Province
          </label>
          <select
            id="filter-state"
            value={selectedState}
            disabled={!selectedCountry}
            onChange={(e) => {
              setSelectedState(e.target.value);
              setSelectedCity('');
            }}
          >
            <option value="">{!selectedCountry ? 'Select Country first' : `All States (${states.length})`}</option>
            {selectedState && !states.some((s) => s.toLowerCase() === selectedState.toLowerCase()) && (
              <option value={selectedState}>{selectedState}</option>
            )}
            {states.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-city"
            style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 4 }}
          >
            3. City
          </label>
          <select
            id="filter-city"
            value={selectedCity}
            disabled={!selectedState}
            onChange={(e) => setSelectedCity(e.target.value)}
          >
            <option value="">{!selectedState ? 'Select State first' : `All Cities (${cities.length})`}</option>
            {selectedCity && !cities.some((c) => c.toLowerCase() === selectedCity.toLowerCase()) && (
              <option value={selectedCity}>{selectedCity}</option>
            )}
            {cities.map((city) => (
              <option key={city} value={city}>
                {city} {cityCounts?.[city] != null ? `(${cityCounts[city]})` : ''}
              </option>
            ))}
          </select>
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

      {listingMode !== 'hospitals' && (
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
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div>
          <label
            htmlFor="filter-rating"
            style={{
              display: 'block',
              fontSize: 11,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: 'var(--text-muted)',
              marginBottom: 5,
            }}
          >
            Min Rating
          </label>
          <select id="filter-rating" value={minRating} onChange={(e) => setMinRating(e.target.value)}>
            <option value="">Any</option>
            <option value="4.5">4.5+</option>
            <option value="4.0">4.0+</option>
            <option value="3.5">3.5+</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-fee"
            style={{
              display: 'block',
              fontSize: 11,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: 'var(--text-muted)',
              marginBottom: 5,
            }}
          >
            Max Fee
          </label>
          <select id="filter-fee" value={maxFee} onChange={(e) => setMaxFee(e.target.value)}>
            <option value="">Any Fee</option>
            <option value="500">Up to ₹500</option>
            <option value="800">Up to ₹800</option>
            <option value="1200">Up to ₹1200</option>
            <option value="2000">Up to ₹2000</option>
          </select>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: listingMode !== 'hospitals' ? '1fr 1fr' : '1fr', gap: 10 }}>
        {listingMode !== 'hospitals' && (
          <div>
            <label
              htmlFor="filter-exp"
              style={{
                display: 'block',
                fontSize: 11,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: 'var(--text-muted)',
                marginBottom: 5,
              }}
            >
              Experience
            </label>
            <select id="filter-exp" value={minExperience} onChange={(e) => setMinExperience(e.target.value)}>
              <option value="">Any</option>
              <option value="5">5+ yrs</option>
              <option value="10">10+ yrs</option>
              <option value="15">15+ yrs</option>
            </select>
          </div>
        )}

        <div>
          <label
            htmlFor="filter-day"
            style={{
              display: 'block',
              fontSize: 11,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: 'var(--text-muted)',
              marginBottom: 5,
            }}
          >
            OPD Day
          </label>
          <select id="filter-day" value={availabilityDay} onChange={(e) => setAvailabilityDay(e.target.value)}>
            <option value="">Any Day</option>
            <option value="Mon">Monday</option>
            <option value="Tue">Tuesday</option>
            <option value="Wed">Wednesday</option>
            <option value="Thu">Thursday</option>
            <option value="Fri">Friday</option>
            <option value="Sat">Saturday</option>
            <option value="Sun">Sunday</option>
          </select>
        </div>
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
          {listingMode === 'hospitals' ? 'Sort Hospitals By' : 'Sort Doctors By'}
        </label>
        {listingMode === 'hospitals' ? (
          <select id="filter-sort" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="recommended">Recommended</option>
            <option value="rating-desc">Rating: High to Low</option>
            <option value="rating-asc">Rating: Low to High</option>
            <option value="name">Name: A–Z</option>
            <option value="name-desc">Name: Z–A</option>
            <option value="fee-asc">Fee: Low to High</option>
            <option value="fee-desc">Fee: High to Low</option>
            <option value="reviews-desc">Most Reviewed</option>
            <option value="reviews-asc">Least Reviewed</option>
            <option value="recent">Recently Added</option>
            <option value="oldest">Oldest Added</option>
          </select>
        ) : (
          <select id="filter-sort" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="recommended">Recommended</option>
            <option value="rating-desc">Rating: High to Low</option>
            <option value="rating-asc">Rating: Low to High</option>
            <option value="fee-asc">Consultation Fee: Low to High</option>
            <option value="fee-desc">Consultation Fee: High to Low</option>
            <option value="experience">Experience: High to Low</option>
            <option value="experience-asc">Experience: Low to High</option>
            <option value="name">Doctor Name: A–Z</option>
            <option value="name-desc">Doctor Name: Z–A</option>
            <option value="reviews-desc">Most Reviewed</option>
            <option value="recent">Recently Added</option>
          </select>
        )}
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={() => {
            setLocNotice('');
            onClearFilters();
          }}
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
          <span>{listingMode === 'hospitals' ? 'Refine Hospitals' : 'Refine Specialists'}</span>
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

      <div className="desktop-only" style={{ flexDirection: 'column', gap: 14 }}>
        {filterControls}
      </div>

      {mobileOpen && (
        <div className="mobile-only" style={{ flexDirection: 'column', gap: 14 }}>
          {filterControls}
        </div>
      )}
    </aside>
  );
};
