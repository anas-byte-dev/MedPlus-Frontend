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
} from 'lucide-react';
import API, { fetchDoctorBootstrap } from '../api';
import { useAuth } from '../context/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import { DoctorCard } from '../components/doctors/DoctorCard';
import { DoctorFilters } from '../components/doctors/DoctorFilters';
import { DoctorProfileModal } from '../components/doctors/DoctorProfileModal';
import { BookingModal } from '../components/appointments/BookingModal';
import { AppointmentList } from '../components/appointments/AppointmentList';
import { DoctorCardSkeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorBanner } from '../components/ui/StateDisplay';
import { Modal } from '../components/ui/Modal';

export const DoctorAppointments = ({ onNavigateLogin, onAppointmentBooked, hideConsultationsTab = false }) => {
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
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedQuery = useDebounce(searchQuery, 200);
  const [sortBy, setSortBy] = useState('experience');
  const [visibleCount, setVisibleCount] = useState(8);

  const [profileDoctor, setProfileDoctor] = useState(null);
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
  }, [selectedCountry, selectedState, selectedCity, selectedHospital, selectedSpecialty, debouncedQuery, sortBy]);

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
    const filtered = doctors.filter((d) => {
      if (selectedCountry && (d.country || 'India').toLowerCase() !== selectedCountry.toLowerCase()) return false;
      if (selectedState && (d.state || '').toLowerCase() !== selectedState.toLowerCase()) return false;
      if (selectedCity && d.city?.toLowerCase() !== selectedCity.toLowerCase()) return false;
      if (selectedHospital && !d.hospital?.toLowerCase().includes(selectedHospital.toLowerCase())) return false;
      if (selectedSpecialty && !d.specialty?.toLowerCase().includes(selectedSpecialty.toLowerCase())) return false;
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
      if (sortBy === 'fee-asc') return (a.consultationFee || 0) - (b.consultationFee || 0);
      if (sortBy === 'fee-desc') return (b.consultationFee || 0) - (a.consultationFee || 0);
      if (sortBy === 'name') return (a.name || '').localeCompare(b.name || '');
      const expDiff = (b.experienceYears || 0) - (a.experienceYears || 0);
      if (expDiff !== 0) return expDiff;
      return (a.name || '').localeCompare(b.name || '');
    });
  }, [doctors, selectedCountry, selectedState, selectedCity, selectedHospital, selectedSpecialty, debouncedQuery, sortBy]);

  const displayedDoctors = filteredAndSortedDoctors.slice(0, visibleCount);
  const hasActiveFilters = Boolean(selectedCountry || selectedState || selectedCity || selectedHospital || selectedSpecialty || searchQuery);

  const handleClearFilters = () => {
    setSelectedCountry('');
    setSelectedState('');
    setSelectedCity('');
    setSelectedHospital('');
    setSelectedSpecialty('');
    setSearchQuery('');
    setSortBy('experience');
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
              aria-label="Search specialists"
              placeholder="Search by doctor name, specialty, qualification, or hospital..."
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
              Showing <strong className="mono-code">{displayedDoctors.length}</strong> of{' '}
              <strong className="mono-code">{filteredAndSortedDoctors.length}</strong> specialists
              {selectedCity ? ` in ${selectedCity}` : ''}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="doctor-list-container" style={{ padding: 16 }}>
            <DoctorCardSkeleton count={4} />
          </div>
        ) : error ? (
          <ErrorBanner message={error} onRetry={() => loadDirectory(true)} />
        ) : filteredAndSortedDoctors.length === 0 ? (
          <EmptyState
            icon={Stethoscope}
            title="No specialists match those filters"
            description="Adjust your city, specialty, or hospital filters to view available physicians."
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
              {displayedDoctors.map((doctor) => (
                <DoctorCard
                  key={doctor.id}
                  doctor={doctor}
                  onViewProfile={(doc) => setProfileDoctor(doc)}
                  onBook={(doc) => handleRequestBooking(doc)}
                />
              ))}
            </div>

            {filteredAndSortedDoctors.length > 8 && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 6, flexWrap: 'wrap' }}>
                {visibleCount < filteredAndSortedDoctors.length ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => Math.min(prev + 8, filteredAndSortedDoctors.length))}
                      className="btn btn-primary btn-sm"
                    >
                      <ChevronDown size={15} />
                      <span>Load More ({Math.min(8, filteredAndSortedDoctors.length - visibleCount)})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisibleCount(filteredAndSortedDoctors.length)}
                      className="btn btn-secondary btn-sm"
                    >
                      <Eye size={14} />
                      <span>Show All ({filteredAndSortedDoctors.length})</span>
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
                Verified Outpatient & Specialist Network
              </div>
              <h1 className="display-heading" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.45rem)', marginBottom: 10 }}>
                Book verified OPD consultations with live slot confirmation.
              </h1>
              <p style={{ fontSize: 15, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 16, maxWidth: 600 }}>
                Compare physicians across {cities.length > 0 ? cities.join(', ') : 'regional medical centers'}, inspect live consulting hours, and reserve an atomic single-holder OPD pass.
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
                <span>1. Select city & specialty</span>
                <span>2. Inspect live IST slots</span>
                <span>3. Receive printable OPD pass</span>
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
                  Regional Network Coverage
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
                }}
              >
                <button
                  type="button"
                  onClick={() => setViewMode('directory')}
                  className={`btn btn-sm ${viewMode === 'directory' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1 }}
                >
                  <Stethoscope size={14} />
                  <span>Directory</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('my-appointments')}
                  className={`btn btn-sm ${viewMode === 'my-appointments' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1 }}
                >
                  <CalendarCheck size={14} />
                  <span>{isAuthenticated ? 'My Passes' : 'Track Pass'}</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {viewMode === 'directory' || hideConsultationsTab ? (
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
                To protect OPD slot integrity, please sign in or create an account (<strong>Patient</strong>, <strong>Doctor</strong>, or <strong>Hospital</strong>) before booking an appointment. You can still browse all specialists or use <strong>Track Pass</strong> without logging in.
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
