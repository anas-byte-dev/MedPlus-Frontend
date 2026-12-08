import React, { useState, useEffect, useMemo } from 'react';
import { Stethoscope, CalendarCheck, Building2, Clock, ChevronDown, ChevronUp, Eye } from 'lucide-react';
import API, { fetchDoctorBootstrap } from '../api';
import { useAuth } from '../context/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import { DoctorCard } from '../components/doctors/DoctorCard';
import { DoctorFilters } from '../components/doctors/DoctorFilters';
import { BookingModal } from '../components/appointments/BookingModal';
import { AppointmentList } from '../components/appointments/AppointmentList';
import { DoctorCardSkeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorBanner } from '../components/ui/StateDisplay';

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

  const [selectedCity, setSelectedCity] = useState('');
  const [selectedHospital, setSelectedHospital] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedQuery = useDebounce(searchQuery, 200);
  const [sortBy, setSortBy] = useState('recommended');
  const [visibleCount, setVisibleCount] = useState(6);

  const [bookingDoctor, setBookingDoctor] = useState(null);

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
    setVisibleCount(6);
  }, [selectedCity, selectedHospital, selectedSpecialty, debouncedQuery, sortBy]);

  const filteredAndSortedDoctors = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    const filtered = doctors.filter((d) => {
      if (selectedCity && d.city?.toLowerCase() !== selectedCity.toLowerCase()) return false;
      if (selectedHospital && !d.hospital?.toLowerCase().includes(selectedHospital.toLowerCase())) return false;
      if (selectedSpecialty && !d.specialty?.toLowerCase().includes(selectedSpecialty.toLowerCase())) return false;
      if (q) {
        const haystack = [d.name, d.specialty, d.hospital, d.city, d.address, d.qualifications]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'experience') return (b.experienceYears || 0) - (a.experienceYears || 0);
      if (sortBy === 'fee-asc') return (a.consultationFee || 0) - (b.consultationFee || 0);
      if (sortBy === 'fee-desc') return (b.consultationFee || 0) - (a.consultationFee || 0);
      if (sortBy === 'name') return (a.name || '').localeCompare(b.name || '');
      if ((b.rating || 0) !== (a.rating || 0)) return (b.rating || 0) - (a.rating || 0);
      return (b.experienceYears || 0) - (a.experienceYears || 0);
    });
  }, [doctors, selectedCity, selectedHospital, selectedSpecialty, debouncedQuery, sortBy]);

  const displayedDoctors = filteredAndSortedDoctors.slice(0, visibleCount);
  const hasActiveFilters = Boolean(selectedCity || selectedHospital || selectedSpecialty || searchQuery);

  const handleClearFilters = () => {
    setSelectedCity('');
    setSelectedHospital('');
    setSelectedSpecialty('');
    setSearchQuery('');
    setSortBy('recommended');
    setVisibleCount(6);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, paddingBottom: 32 }}>
      <section className="surface-card" style={{ padding: '22px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ maxWidth: 700 }}>
            <h1 style={{ fontWeight: 800, color: 'var(--text-main)', marginBottom: 6 }}>
              Specialist Consultations & OPD Scheduling
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.55, marginBottom: 12 }}>
              Find verified physicians across {cities.length > 0 ? cities.join(', ') : 'regional medical centers'} and book an in-person or telehealth consultation with an instant OPD pass.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap', fontSize: 12.5, color: 'var(--text-muted)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Stethoscope size={15} color="var(--success)" />
                <span>{doctors.length} Specialist Doctors</span>
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Building2 size={15} color="var(--accent-blue)" />
                <span>{hospitals.length} Hospitals & Clinics</span>
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Clock size={15} color="var(--warning)" />
                <span>Printable A4 OPD Passes</span>
              </span>
            </div>
          </div>

          {!hideConsultationsTab && (
            <div
              style={{
                display: 'flex',
                backgroundColor: 'var(--bg-muted)',
                padding: 4,
                borderRadius: 10,
                border: '1px solid var(--border)',
                gap: 4,
                width: '100%',
                maxWidth: 360,
              }}
            >
              <button
                type="button"
                onClick={() => setViewMode('directory')}
                className={`btn btn-sm ${viewMode === 'directory' ? 'btn-primary' : 'btn-secondary'}`}
                style={{ flex: 1 }}
              >
                <Stethoscope size={14} />
                <span>Browse Doctors ({doctors.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('my-appointments')}
                className={`btn btn-sm ${viewMode === 'my-appointments' ? 'btn-primary' : 'btn-secondary'}`}
                style={{ flex: 1 }}
              >
                <CalendarCheck size={14} />
                <span>{isAuthenticated ? 'My Consultations' : 'Track Pass'}</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {viewMode === 'directory' || hideConsultationsTab ? (
        <>
          <DoctorFilters
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            selectedCity={selectedCity}
            setSelectedCity={setSelectedCity}
            selectedHospital={selectedHospital}
            setSelectedHospital={setSelectedHospital}
            selectedSpecialty={selectedSpecialty}
            setSelectedSpecialty={setSelectedSpecialty}
            sortBy={sortBy}
            setSortBy={setSortBy}
            cities={cities}
            cityCounts={cityCounts}
            totalDoctors={doctors.length}
            hospitals={hospitals}
            specialties={specialties}
            hasActiveFilters={hasActiveFilters}
            onClearFilters={handleClearFilters}
          />

          {loading ? (
            <div className="doctors-grid">
              {Array.from({ length: 6 }).map((_, idx) => (
                <DoctorCardSkeleton key={idx} />
              ))}
            </div>
          ) : error ? (
            <ErrorBanner message={error} onRetry={() => loadDirectory(true)} />
          ) : filteredAndSortedDoctors.length === 0 ? (
            <EmptyState
              icon={Stethoscope}
              title="No specialists match your filters"
              description="Try clearing a city, hospital, or specialty filter to see more physicians."
              action={
                <button type="button" onClick={handleClearFilters} className="btn btn-secondary btn-sm">
                  Clear All Filters
                </button>
              }
            />
          ) : (
            <>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                  padding: '8px 14px',
                  borderRadius: 10,
                  backgroundColor: 'var(--bg-muted)',
                  border: '1px solid var(--border)',
                  fontSize: 13,
                  color: 'var(--text-secondary)',
                }}
              >
                <span>
                  Showing <strong>{displayedDoctors.length}</strong> of{' '}
                  <strong>{filteredAndSortedDoctors.length}</strong> specialists
                  {selectedCity ? ` in ${selectedCity}` : ''}
                </span>
                {visibleCount < filteredAndSortedDoctors.length && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount(filteredAndSortedDoctors.length)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--accent-blue)',
                      fontWeight: 700,
                      fontSize: 12.5,
                      cursor: 'pointer',
                    }}
                  >
                    Show All ({filteredAndSortedDoctors.length})
                  </button>
                )}
              </div>

              <div className="doctors-grid">
                {displayedDoctors.map((doctor) => (
                  <DoctorCard key={doctor.id} doctor={doctor} onBook={setBookingDoctor} />
                ))}
              </div>

              {filteredAndSortedDoctors.length > 6 && (
                <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 8, flexWrap: 'wrap' }}>
                  {visibleCount < filteredAndSortedDoctors.length ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setVisibleCount((prev) => Math.min(prev + 6, filteredAndSortedDoctors.length))}
                        className="btn btn-primary btn-sm"
                      >
                        <ChevronDown size={15} />
                        <span>Load More ({Math.min(6, filteredAndSortedDoctors.length - visibleCount)})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setVisibleCount(filteredAndSortedDoctors.length)}
                        className="btn btn-secondary btn-sm"
                      >
                        <Eye size={14} />
                        <span>View All ({filteredAndSortedDoctors.length})</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setVisibleCount(6);
                        window.scrollTo({ top: 260, behavior: 'smooth' });
                      }}
                      className="btn btn-secondary btn-sm"
                    >
                      <ChevronUp size={15} />
                      <span>Collapse List</span>
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </>
      ) : (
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
      )}

      <BookingModal
        doctor={bookingDoctor}
        user={user}
        onClose={() => setBookingDoctor(null)}
        onBooked={(apt) => {
          if (isAuthenticated) fetchAppointments();
          onAppointmentBooked?.(apt);
        }}
        onViewConsultations={() => setViewMode('my-appointments')}
      />
    </div>
  );
};
