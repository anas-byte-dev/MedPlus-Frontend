import React, { useState, useEffect, useMemo } from 'react';
import {
  Stethoscope,
  CalendarCheck,
  Search,
  X,
  ChevronDown,
  ChevronUp,
  Eye,
  FileCheck2,
  MapPin,
  LogIn,
  ShieldAlert,
  Building2,
  BookOpen,
} from 'lucide-react';
import API, { fetchDoctorBootstrap } from '../api';
import { useAuth } from '../context/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import { DoctorCard } from '../components/doctors/DoctorCard';
import { HospitalCard } from '../components/hospitals/HospitalCard';
import { DoctorFilters } from '../components/doctors/DoctorFilters';
import { DoctorProfileModal } from '../components/doctors/DoctorProfileModal';
import { HospitalProfileModal } from '../components/hospitals/HospitalProfileModal';
import { BookingModal } from '../components/appointments/BookingModal';
import { AppointmentList } from '../components/appointments/AppointmentList';
import { DoctorCardSkeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorBanner } from '../components/ui/StateDisplay';
import { Modal } from '../components/ui/Modal';

const matchesAvailabilityDay = (daysStr, targetDay) => {
  if (!targetDay) return true;
  if (!daysStr) return false;
  const s = daysStr.toLowerCase();
  const d = targetDay.toLowerCase();
  if (s.includes(d)) return true;
  if (s.includes('mon - sat') || s.includes('monday-saturday') || s.includes('mon-sat')) {
    return ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'].includes(d);
  }
  if (s.includes('mon - fri') || s.includes('monday-friday') || s.includes('mon-fri')) {
    return ['mon', 'tue', 'wed', 'thu', 'fri'].includes(d);
  }
  if (s.includes('all') || s.includes('daily') || s.includes('24x7') || s.includes('24/7')) {
    return true;
  }
  return false;
};

export const DoctorAppointments = ({
  onNavigateLogin,
  onNavigateHowItWorks,
  onNavigateFaq,
  onAppointmentBooked,
  hideConsultationsTab = false,
}) => {
  const { user, isAuthenticated } = useAuth();

  const [viewMode, setViewMode] = useState('directory');
  const [doctors, setDoctors] = useState([]);
  const [cities, setCities] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [cityCounts, setCityCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedCountry, setSelectedCountry] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedHospital, setSelectedHospital] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('');
  const [minRating, setMinRating] = useState('');
  const [maxFee, setMaxFee] = useState('');
  const [minExperience, setMinExperience] = useState('');
  const [availabilityDay, setAvailabilityDay] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedQuery = useDebounce(searchQuery, 200);
  const [sortBy, setSortBy] = useState('recommended');
  const [visibleCount, setVisibleCount] = useState(8);

  const [profileDoctor, setProfileDoctor] = useState(null);
  const [profileHospital, setProfileHospital] = useState(null);
  const [bookingContext, setBookingContext] = useState(null); // { doctor, date, slot }
  const [authPromptDoctor, setAuthPromptDoctor] = useState(null);

  const [appointments, setAppointments] = useState([]);
  const [loadingAppointments, setLoadingAppointments] = useState(false);
  const [appointmentsError, setAppointmentsError] = useState(null);

  const loadDirectory = async (force = false) => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchDoctorBootstrap(force);
      setDoctors(data.doctors || []);
      setCities(data.cities || []);
      setHospitals(data.hospitals || []);
      setSpecialties(data.specialties || []);
      setCityCounts(data.cityCounts || {});
    } catch (err) {
      console.error('Failed to load doctors directory:', err);
      setError('Unable to load the specialist directory. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchAppointments = async () => {
    if (!isAuthenticated) {
      setAppointments([]);
      return;
    }
    try {
      setLoadingAppointments(true);
      setAppointmentsError(null);
      const res = await API.get('/api/appointments');
      setAppointments(res.data || []);
    } catch (err) {
      console.error('Failed to load appointments:', err);
      setAppointmentsError(err.response?.data?.message || 'Unable to load your consultations.');
    } finally {
      setLoadingAppointments(false);
    }
  };

  useEffect(() => {
    loadDirectory();
  }, []);

  useEffect(() => {
    if (viewMode === 'my-appointments' && isAuthenticated) {
      fetchAppointments();
    }
  }, [viewMode, isAuthenticated]);

  useEffect(() => {
    setVisibleCount(8);
  }, [
    viewMode,
    selectedCountry,
    selectedState,
    selectedCity,
    selectedHospital,
    selectedSpecialty,
    minRating,
    maxFee,
    minExperience,
    availabilityDay,
    debouncedQuery,
    sortBy,
  ]);

  const derivedCountries = useMemo(() => {
    const set = new Set(doctors.map((d) => d.country || 'India').filter(Boolean));
    return Array.from(set).sort();
  }, [doctors]);

  const derivedStates = useMemo(() => {
    const list = doctors
      .filter((d) => !selectedCountry || (d.country || 'India').toLowerCase() === selectedCountry.toLowerCase())
      .map((d) => d.state)
      .filter(Boolean);
    return Array.from(new Set(list)).sort();
  }, [doctors, selectedCountry]);

  const derivedCities = useMemo(() => {
    const list = doctors
      .filter((d) => {
        if (selectedCountry && (d.country || 'India').toLowerCase() !== selectedCountry.toLowerCase()) return false;
        if (selectedState && (d.state || '').toLowerCase() !== selectedState.toLowerCase()) return false;
        return true;
      })
      .map((d) => d.city)
      .filter(Boolean);
    return Array.from(new Set(list)).sort();
  }, [doctors, selectedCountry, selectedState]);

  const filteredAndSortedDoctors = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    const minRatingVal = minRating ? Number(minRating) : null;
    const maxFeeVal = maxFee ? Number(maxFee) : null;
    const minExpVal = minExperience ? Number(minExperience) : null;

    const filtered = doctors.filter((d) => {
      if (selectedCountry && (d.country || 'India').toLowerCase() !== selectedCountry.toLowerCase()) return false;
      if (selectedState && (d.state || '').toLowerCase() !== selectedState.toLowerCase()) return false;
      if (selectedCity && d.city?.toLowerCase() !== selectedCity.toLowerCase()) return false;
      if (selectedHospital && !d.hospital?.toLowerCase().includes(selectedHospital.toLowerCase())) return false;
      if (selectedSpecialty && !d.specialty?.toLowerCase().includes(selectedSpecialty.toLowerCase())) return false;
      if (minRatingVal != null && (d.rating == null || Number(d.rating) < minRatingVal)) return false;
      if (maxFeeVal != null && d.consultationFee != null && Number(d.consultationFee) > maxFeeVal) return false;
      if (minExpVal != null && (d.experienceYears == null || Number(d.experienceYears) < minExpVal)) return false;
      if (availabilityDay && !matchesAvailabilityDay(d.availableDays, availabilityDay)) return false;
      if (q) {
        const haystack = [d.name, d.specialty, d.hospital, d.country, d.state, d.city, d.address, d.qualifications]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      const tie = () => (a.name || '').localeCompare(b.name || '') || (a.id || 0) - (b.id || 0);
      if (sortBy === 'recommended') {
        const scoreA = (a.verified !== false ? 10 : 0) + (Number(a.rating) || 0) * 2 + Math.min(Number(a.experienceYears) || 0, 20) * 0.1;
        const scoreB = (b.verified !== false ? 10 : 0) + (Number(b.rating) || 0) * 2 + Math.min(Number(b.experienceYears) || 0, 20) * 0.1;
        if (scoreB !== scoreA) return scoreB - scoreA;
        return tie();
      }
      if (sortBy === 'rating-desc') return (Number(b.rating) || 0) - (Number(a.rating) || 0) || tie();
      if (sortBy === 'rating-asc') return (Number(a.rating) || 999) - (Number(b.rating) || 999) || tie();
      if (sortBy === 'fee-asc') return (Number(a.consultationFee) || 999999) - (Number(b.consultationFee) || 999999) || tie();
      if (sortBy === 'fee-desc') return (Number(b.consultationFee) || 0) - (Number(a.consultationFee) || 0) || tie();
      if (sortBy === 'experience') return (Number(b.experienceYears) || 0) - (Number(a.experienceYears) || 0) || tie();
      if (sortBy === 'experience-asc') return (Number(a.experienceYears) || 999) - (Number(b.experienceYears) || 999) || tie();
      if (sortBy === 'name') return (a.name || '').localeCompare(b.name || '') || (a.id || 0) - (b.id || 0);
      if (sortBy === 'name-desc') return (b.name || '').localeCompare(a.name || '') || (a.id || 0) - (b.id || 0);
      if (sortBy === 'reviews-desc') return (Number(b.reviewCount) || 0) - (Number(a.reviewCount) || 0) || tie();
      if (sortBy === 'recent') {
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tb - ta || (b.id || 0) - (a.id || 0);
      }
      return tie();
    });
  }, [
    doctors,
    selectedCountry,
    selectedState,
    selectedCity,
    selectedHospital,
    selectedSpecialty,
    minRating,
    maxFee,
    minExperience,
    availabilityDay,
    debouncedQuery,
    sortBy,
  ]);

  const hospitalGroups = useMemo(() => {
    const map = {};
    doctors.forEach((d) => {
      const hospName = (d.hospital || '').trim();
      if (!hospName) return;
      const key = hospName.toLowerCase();
      if (!map[key]) {
        map[key] = {
          name: hospName,
          doctors: [],
          cities: new Set(),
          states: new Set(),
          countries: new Set(),
          specialties: new Set(),
          addresses: [],
          ratingSum: 0,
          ratingCount: 0,
          totalReviews: 0,
          minFee: null,
          maxFee: null,
          availableDaysList: new Set(),
          latestCreatedAt: 0,
          earliestCreatedAt: Number.MAX_SAFE_INTEGER,
        };
      }
      const g = map[key];
      g.doctors.push(d);
      if (d.city) g.cities.add(d.city);
      if (d.state) g.states.add(d.state);
      if (d.country) g.countries.add(d.country);
      if (d.specialty) g.specialties.add(d.specialty);
      if (d.address && !g.addresses.includes(d.address)) g.addresses.push(d.address);
      if (d.rating != null) {
        g.ratingSum += Number(d.rating);
        g.ratingCount += 1;
      }
      if (d.reviewCount != null) g.totalReviews += Number(d.reviewCount) || 0;
      if (d.consultationFee != null) {
        const fee = Number(d.consultationFee);
        g.minFee = g.minFee == null ? fee : Math.min(g.minFee, fee);
        g.maxFee = g.maxFee == null ? fee : Math.max(g.maxFee, fee);
      }
      if (d.availableDays) g.availableDaysList.add(d.availableDays);
      if (d.createdAt) {
        const ts = new Date(d.createdAt).getTime();
        if (!Number.isNaN(ts)) {
          g.latestCreatedAt = Math.max(g.latestCreatedAt, ts);
          g.earliestCreatedAt = Math.min(g.earliestCreatedAt, ts);
        }
      }
    });

    return Object.values(map).map((g) => ({
      name: g.name,
      doctors: g.doctors,
      doctorCount: g.doctors.length,
      cities: Array.from(g.cities).sort(),
      state: Array.from(g.states)[0] || '',
      country: Array.from(g.countries)[0] || 'India',
      specialties: Array.from(g.specialties).sort(),
      primaryAddress: g.addresses[0] || '',
      avgRating: g.ratingCount > 0 ? g.ratingSum / g.ratingCount : null,
      totalReviews: g.totalReviews,
      minFee: g.minFee != null ? g.minFee : 600,
      maxFee: g.maxFee != null ? g.maxFee : 600,
      availableDaysSummary: Array.from(g.availableDaysList)[0] || '',
      latestCreatedAt: g.latestCreatedAt,
      earliestCreatedAt: g.earliestCreatedAt === Number.MAX_SAFE_INTEGER ? 0 : g.earliestCreatedAt,
    }));
  }, [doctors]);

  const filteredAndSortedHospitals = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    const minRatingVal = minRating ? Number(minRating) : null;
    const maxFeeVal = maxFee ? Number(maxFee) : null;

    const filtered = hospitalGroups.filter((h) => {
      if (selectedCountry && (h.country || 'India').toLowerCase() !== selectedCountry.toLowerCase()) return false;
      if (selectedState && (h.state || '').toLowerCase() !== selectedState.toLowerCase()) return false;
      if (selectedCity && !h.cities.some((c) => c.toLowerCase() === selectedCity.toLowerCase())) return false;
      if (selectedSpecialty && !h.specialties.some((s) => s.toLowerCase().includes(selectedSpecialty.toLowerCase()))) return false;
      if (minRatingVal != null && (h.avgRating == null || h.avgRating < minRatingVal)) return false;
      if (maxFeeVal != null && h.minFee > maxFeeVal) return false;
      if (availabilityDay && !h.doctors.some((d) => matchesAvailabilityDay(d.availableDays, availabilityDay))) return false;
      if (q) {
        const haystack = [h.name, h.cities.join(' '), h.state, h.country, h.specialties.join(' '), h.primaryAddress]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      const tie = () => a.name.localeCompare(b.name);
      if (sortBy === 'recommended') {
        const scoreA = a.doctorCount * 2 + (a.avgRating || 0);
        const scoreB = b.doctorCount * 2 + (b.avgRating || 0);
        if (scoreB !== scoreA) return scoreB - scoreA;
        return tie();
      }
      if (sortBy === 'rating-desc') return (b.avgRating || 0) - (a.avgRating || 0) || tie();
      if (sortBy === 'rating-asc') return (a.avgRating || 999) - (b.avgRating || 999) || tie();
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'name-desc') return b.name.localeCompare(a.name);
      if (sortBy === 'fee-asc') return a.minFee - b.minFee || tie();
      if (sortBy === 'fee-desc') return b.maxFee - a.maxFee || tie();
      if (sortBy === 'reviews-desc') return b.totalReviews - a.totalReviews || tie();
      if (sortBy === 'reviews-asc') return a.totalReviews - b.totalReviews || tie();
      if (sortBy === 'recent') return b.latestCreatedAt - a.latestCreatedAt || tie();
      if (sortBy === 'oldest') return a.earliestCreatedAt - b.earliestCreatedAt || tie();
      return tie();
    });
  }, [
    hospitalGroups,
    selectedCountry,
    selectedState,
    selectedCity,
    selectedSpecialty,
    minRating,
    maxFee,
    availabilityDay,
    debouncedQuery,
    sortBy,
  ]);

  const activeList = viewMode === 'hospitals' ? filteredAndSortedHospitals : filteredAndSortedDoctors;
  const displayedDoctors = filteredAndSortedDoctors.slice(0, visibleCount);
  const displayedHospitals = filteredAndSortedHospitals.slice(0, visibleCount);
  const hasActiveFilters = Boolean(
    selectedCountry || selectedState || selectedCity || selectedHospital || selectedSpecialty
    || minRating || maxFee || minExperience || availabilityDay || searchQuery
  );

  const activeFilterChips = [
    selectedCountry && { key: 'country', label: `Country: ${selectedCountry}`, clear: () => { setSelectedCountry(''); setSelectedState(''); setSelectedCity(''); } },
    selectedState && { key: 'state', label: `State: ${selectedState}`, clear: () => { setSelectedState(''); setSelectedCity(''); } },
    selectedCity && { key: 'city', label: `City: ${selectedCity}`, clear: () => setSelectedCity('') },
    selectedSpecialty && { key: 'specialty', label: `Specialty: ${selectedSpecialty}`, clear: () => setSelectedSpecialty('') },
    selectedHospital && { key: 'hospital', label: `Hospital: ${selectedHospital}`, clear: () => setSelectedHospital('') },
    minRating && { key: 'rating', label: `Rating: ${minRating}+`, clear: () => setMinRating('') },
    maxFee && { key: 'fee', label: `Fee <= ₹${maxFee}`, clear: () => setMaxFee('') },
    minExperience && { key: 'exp', label: `Exp: ${minExperience}+ yrs`, clear: () => setMinExperience('') },
    availabilityDay && { key: 'day', label: `OPD Day: ${availabilityDay}`, clear: () => setAvailabilityDay('') },
    searchQuery && { key: 'search', label: `Search: "${searchQuery}"`, clear: () => setSearchQuery('') },
  ].filter(Boolean);

  const handleClearFilters = () => {
    setSelectedCountry('');
    setSelectedState('');
    setSelectedCity('');
    setSelectedHospital('');
    setSelectedSpecialty('');
    setMinRating('');
    setMaxFee('');
    setMinExperience('');
    setAvailabilityDay('');
    setSearchQuery('');
    setSortBy('recommended');
    setVisibleCount(8);
  };

  const handleRequestBooking = (doc, date = null, slot = null) => {
    if (!isAuthenticated) {
      setProfileDoctor(null);
      setAuthPromptDoctor(doc);
      return;
    }
    setProfileDoctor(null);
    setBookingContext({ doctor: doc, date, slot });
  };

  const quickSpecialties = useMemo(() => specialties.slice(0, 5), [specialties]);

  const directorySection = (
    <div
      className="directory-workspace"
      style={hideConsultationsTab ? { padding: '8px 0 24px', maxWidth: 'none' } : undefined}
    >
      <DoctorFilters
        listingMode={viewMode}
        selectedCountry={selectedCountry}
        setSelectedCountry={setSelectedCountry}
        selectedState={selectedState}
        setSelectedState={setSelectedState}
        selectedCity={selectedCity}
        setSelectedCity={setSelectedCity}
        selectedHospital={selectedHospital}
        setSelectedHospital={setSelectedHospital}
        selectedSpecialty={selectedSpecialty}
        setSelectedSpecialty={setSelectedSpecialty}
        minRating={minRating}
        setMinRating={setMinRating}
        maxFee={maxFee}
        setMaxFee={setMaxFee}
        minExperience={minExperience}
        setMinExperience={setMinExperience}
        availabilityDay={availabilityDay}
        setAvailabilityDay={setAvailabilityDay}
        sortBy={sortBy}
        setSortBy={setSortBy}
        countries={derivedCountries}
        states={derivedStates}
        cities={derivedCities.length > 0 ? derivedCities : cities}
        cityCounts={cityCounts}
        hospitals={hospitals}
        specialties={specialties}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={handleClearFilters}
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
        <div
          style={{
            display: 'flex',
            gap: 12,
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ flex: '1 1 280px', position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 12, pointerEvents: 'none' }} />
            <input
              type="search"
              aria-label={viewMode === 'hospitals' ? 'Search hospitals' : 'Search specialists'}
              placeholder={
                viewMode === 'hospitals'
                  ? 'Search hospitals by facility name, city, or department...'
                  : 'Search by doctor name, specialty, qualification, or hospital...'
              }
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

          <div style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 10 }}>
            <span>
              Showing <strong className="mono-code">{Math.min(visibleCount, activeList.length)}</strong> of{' '}
              <strong className="mono-code">{activeList.length}</strong>{' '}
              {viewMode === 'hospitals' ? 'hospitals' : 'specialists'}
              {selectedCity ? ` in ${selectedCity}` : ''}
            </span>
          </div>
        </div>

        {activeFilterChips.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            {activeFilterChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.clear}
                className="badge badge-secondary"
                style={{ cursor: 'pointer', gap: 5, padding: '4px 9px' }}
                title="Remove filter"
              >
                <span>{chip.label}</span>
                <X size={11} />
              </button>
            ))}
            <button
              type="button"
              onClick={handleClearFilters}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--accent-blue)',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                padding: '2px 6px',
              }}
            >
              Clear All
            </button>
          </div>
        )}

        {loading ? (
          <div className="doctor-list-container" style={{ padding: 16 }}>
            <DoctorCardSkeleton count={4} />
          </div>
        ) : error ? (
          <ErrorBanner message={error} onRetry={() => loadDirectory(true)} />
        ) : activeList.length === 0 ? (
          <EmptyState
            icon={viewMode === 'hospitals' ? Building2 : Stethoscope}
            title={viewMode === 'hospitals' ? 'No hospitals match those filters' : 'No specialists match those filters'}
            description="Adjust your location, specialty, rating, fee, or OPD day filters to see matching records."
            action={
              hasActiveFilters && (
                <button type="button" onClick={handleClearFilters} className="btn btn-primary btn-sm">
                  Reset All Filters
                </button>
              )
            }
          />
        ) : (
          <>
            <div className="doctor-list-container">
              {viewMode === 'hospitals'
                ? displayedHospitals.map((hosp) => (
                    <HospitalCard
                      key={hosp.name}
                      hospital={hosp}
                      onViewHospital={(h) => setProfileHospital(h)}
                      onFilterDoctors={(hospName) => {
                        setSelectedHospital(hospName);
                        setViewMode('directory');
                      }}
                    />
                  ))
                : displayedDoctors.map((doctor) => (
                    <DoctorCard
                      key={doctor.id}
                      doctor={doctor}
                      onViewProfile={(doc) => setProfileDoctor(doc)}
                      onBook={(doc) => handleRequestBooking(doc)}
                    />
                  ))}
            </div>

            {activeList.length > 8 && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 6, flexWrap: 'wrap' }}>
                {visibleCount < activeList.length ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => Math.min(prev + 8, activeList.length))}
                      className="btn btn-primary btn-sm"
                    >
                      <ChevronDown size={15} />
                      <span>Load More ({Math.min(8, activeList.length - visibleCount)})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisibleCount(activeList.length)}
                      className="btn btn-secondary btn-sm"
                    >
                      <Eye size={14} />
                      <span>Show All ({activeList.length})</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setVisibleCount(8);
                      window.scrollTo({ top: 240, behavior: 'smooth' });
                    }}
                    className="btn btn-secondary btn-sm"
                  >
                    <ChevronUp size={15} />
                    <span>Show Less</span>
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );

  return (
    <div>
      {!hideConsultationsTab && (
        <section className="editorial-band">
          <div className="hero-split">
            <div>
              <div
                style={{
                  fontSize: 11.5,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: 'var(--accent-blue)',
                  marginBottom: 8,
                }}
              >
                OPD Booking &amp; Specialist Directory
              </div>
              <h1 className="display-heading" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.45rem)', marginBottom: 10 }}>
                Book an in-clinic OPD consultation in minutes.
              </h1>
              <p style={{ fontSize: 15, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 16, maxWidth: 600 }}>
                Browse physicians across {cities.length > 0 ? cities.join(', ') : 'our partner hospitals'}, check real-time consulting hours, and download your clinic visit pass.
              </p>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '8px 20px',
                  fontSize: 12.5,
                  color: 'var(--text-muted)',
                  marginBottom: 16,
                }}
              >
                <span>1. Pick city &amp; specialty</span>
                <span>2. Choose an open time</span>
                <span>3. Download visit pass</span>
              </div>

              {quickSpecialties.length > 0 && viewMode === 'directory' && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                  <span style={{ fontSize: 11.5, color: 'var(--text-dim)', marginRight: 4, fontWeight: 600 }}>
                    Common departments:
                  </span>
                  {quickSpecialties.map((spec) => (
                    <button
                      key={spec}
                      type="button"
                      onClick={() => setSelectedSpecialty(selectedSpecialty === spec ? '' : spec)}
                      className={`btn btn-sm ${selectedSpecialty === spec ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ padding: '4px 10px', fontSize: 12 }}
                    >
                      {spec}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div
              className="surface-card"
              style={{
                padding: 18,
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 10 }}>
                <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
                  Clinic Network Summary
                </span>
                <FileCheck2 size={15} color="var(--primary)" />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                <div>
                  <div className="mono-code" style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-main)' }}>
                    {doctors.length || '—'}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Specialists</div>
                </div>
                <div>
                  <div className="mono-code" style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-main)' }}>
                    {hospitals.length || '—'}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Hospitals</div>
                </div>
                <div>
                  <div className="mono-code" style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-main)' }}>
                    {cities.length || '—'}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Cities</div>
                </div>
              </div>

              {cities.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, fontSize: 11.5, color: 'var(--text-muted)' }}>
                  <MapPin size={13} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{cities.join(' · ')}</span>
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  gap: 8,
                  paddingTop: 10,
                  borderTop: '1px solid var(--border-subtle)',
                  flexWrap: 'wrap',
                }}
              >
                <button
                  type="button"
                  onClick={() => setViewMode('directory')}
                  className={`btn btn-sm ${viewMode === 'directory' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: '1 1 90px' }}
                >
                  <Stethoscope size={14} />
                  <span>Doctors</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('hospitals')}
                  className={`btn btn-sm ${viewMode === 'hospitals' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: '1 1 95px' }}
                >
                  <Building2 size={14} />
                  <span>Hospitals</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('my-appointments')}
                  className={`btn btn-sm ${viewMode === 'my-appointments' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: '1 1 105px' }}
                >
                  <CalendarCheck size={14} />
                  <span>{isAuthenticated ? 'My Passes' : 'Track Pass'}</span>
                </button>
              </div>
              {onNavigateHowItWorks && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingTop: 4, fontSize: 12 }}>
                  <button
                    type="button"
                    onClick={onNavigateHowItWorks}
                    style={{ background: 'none', border: 'none', padding: 0, color: 'var(--accent-blue)', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    <BookOpen size={13} />
                    <span>How booking works</span>
                  </button>
                  {onNavigateFaq && (
                    <button
                      type="button"
                      onClick={onNavigateFaq}
                      style={{ background: 'none', border: 'none', padding: 0, color: 'var(--text-muted)', fontWeight: 600, cursor: 'pointer' }}
                    >
                      FAQ &amp; Help
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {viewMode === 'directory' || viewMode === 'hospitals' || hideConsultationsTab ? (
        directorySection
      ) : (
        <div className="page-shell">
          <AppointmentList
            appointments={appointments}
            loading={loadingAppointments}
            error={appointmentsError}
            onRetry={fetchAppointments}
            onExploreDoctors={() => setViewMode('directory')}
            isAuthenticated={isAuthenticated}
            onNavigateLogin={onNavigateLogin}
            onRefreshAfterCancel={fetchAppointments}
          />
        </div>
      )}

      <DoctorProfileModal
        doctor={profileDoctor}
        onClose={() => setProfileDoctor(null)}
        onBookSlot={(doc, date, slot) => handleRequestBooking(doc, date, slot)}
      />

      <HospitalProfileModal
        hospital={profileHospital}
        onClose={() => setProfileHospital(null)}
        onViewDoctor={(doc) => setProfileDoctor(doc)}
        onBookDoctor={(doc) => handleRequestBooking(doc)}
        onFilterAllDoctors={(hospName) => {
          setSelectedHospital(hospName);
          setViewMode('directory');
        }}
      />

      <Modal
        open={Boolean(authPromptDoctor)}
        onClose={() => setAuthPromptDoctor(null)}
        title="Sign In Required to Book"
        subtitle={authPromptDoctor ? `${authPromptDoctor.name} · ${authPromptDoctor.hospital}` : 'OPD Reservation'}
        maxWidth={460}
      >
        {authPromptDoctor && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <ShieldAlert size={22} color="var(--accent-blue)" style={{ flexShrink: 0, marginTop: 2 }} />
              <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55 }}>
                Please sign in or create an account (<strong>Patient</strong>, <strong>Doctor</strong>, or <strong>Hospital</strong>) to reserve a consultation slot. You can continue browsing specialists or check an existing booking pass without signing in.
              </p>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" onClick={() => setAuthPromptDoctor(null)} className="btn btn-secondary btn-sm">
                Continue Browsing
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthPromptDoctor(null);
                  onNavigateLogin?.();
                }}
                className="btn btn-primary btn-sm"
              >
                <LogIn size={14} />
                <span>Sign In / Register</span>
              </button>
            </div>
          </div>
        )}
      </Modal>

      <BookingModal
        doctor={bookingContext?.doctor || null}
        initialDate={bookingContext?.date || null}
        initialSlot={bookingContext?.slot || null}
        user={user}
        onClose={() => setBookingContext(null)}
        onBooked={(apt) => {
          if (isAuthenticated) fetchAppointments();
          onAppointmentBooked?.(apt);
        }}
        onViewConsultations={() => setViewMode('my-appointments')}
      />
    </div>
  );
};
