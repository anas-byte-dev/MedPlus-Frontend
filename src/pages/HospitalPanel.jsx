import React, { useState, useEffect } from 'react';
import {
  Building2,
  Stethoscope,
  Calendar,
  Plus,
  Clock,
  MapPin,
  Search,
  RefreshCw,
  Bed,
  Download,
  UserCog,
} from 'lucide-react';
import API, { invalidateDoctorBootstrapCache } from '../api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ListSkeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorBanner } from '../components/ui/StateDisplay';
import { Modal } from '../components/ui/Modal';
import { ProfileSettingsModal } from '../components/ui/ProfileSettingsModal';
import { downloadAppointmentPdf } from '../utils/downloadPdf';

export const HospitalPanel = () => {
  const { user } = useAuth();
  const hospitalName = user?.hospital || 'Hospital Facility';

  const [activeTab, setActiveTab] = useState('doctors');
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showAddDoctorModal, setShowAddDoctorModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [addingDoctor, setAddingDoctor] = useState(false);
  const [addError, setAddError] = useState(null);
  const [doctorForm, setDoctorForm] = useState({
    name: '',
    specialty: 'General Medicine',
    city: 'Muzaffarpur',
    hospital: hospitalName,
    address: '',
    designation: 'Consultant Specialist',
    qualifications: 'MBBS, MD',
    experienceYears: 10,
    consultationFee: 700,
    availableDays: 'Mon - Sat',
    availableTimeSlots: '10:00 AM - 02:00 PM',
    loginEmail: '',
    loginPassword: '',
  });

  const [doctorSearch, setDoctorSearch] = useState('');
  const [appointmentSearch, setAppointmentSearch] = useState('');

  const fetchHospitalData = async () => {
    setLoading(true);
    setError(null);
    try {
      const doctorParams = user?.hospital ? { hospital: user.hospital } : {};
      const [docRes, aptRes, deptRes] = await Promise.all([
        API.get('/api/doctors', { params: doctorParams }),
        API.get('/api/appointments'),
        API.get('/api/departments'),
      ]);
      setDoctors(docRes.data || []);
      setAppointments(aptRes.data || []);
      setDepartments(deptRes.data || []);
    } catch (err) {
      console.error('Failed to load hospital operations data', err);
      setError(err.response?.data?.message || 'Unable to load hospital operations data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHospitalData();
  }, [user?.hospital]);

  const handleAddDoctor = async (e) => {
    e.preventDefault();
    setAddingDoctor(true);
    setAddError(null);
    try {
      const hasPortalCredentials = Boolean(doctorForm.loginEmail?.trim() && doctorForm.loginPassword);
      let createdDoc;
      if (hasPortalCredentials) {
        const res = await API.post('/api/auth/hospital/doctors', {
          fullName: doctorForm.name.trim(),
          email: doctorForm.loginEmail.trim(),
          password: doctorForm.loginPassword,
          role: 'ROLE_DOCTOR',
          hospital: user?.hospital || doctorForm.hospital || 'Hospital Medical Center',
          city: doctorForm.city,
          address: doctorForm.address,
          specialty: doctorForm.specialty,
          designation: doctorForm.designation,
          qualifications: doctorForm.qualifications,
          experienceYears: doctorForm.experienceYears,
          consultationFee: doctorForm.consultationFee,
          availableDays: doctorForm.availableDays,
          availableTimeSlots: doctorForm.availableTimeSlots,
        });
        createdDoc = res.data?.doctor;
      } else {
        const res = await API.post('/api/doctors', {
          ...doctorForm,
          hospital: user?.hospital || doctorForm.hospital || 'Hospital Medical Center',
        });
        createdDoc = res.data;
      }
      if (createdDoc) {
        setDoctors((prev) => [createdDoc, ...prev]);
      }
      invalidateDoctorBootstrapCache();
      setShowAddDoctorModal(false);
      setDoctorForm({
        name: '',
        specialty: 'General Medicine',
        city: 'Muzaffarpur',
        hospital: hospitalName,
        address: '',
        designation: 'Consultant Specialist',
        qualifications: 'MBBS, MD',
        experienceYears: 10,
        consultationFee: 700,
        availableDays: 'Mon - Sat',
        availableTimeSlots: '10:00 AM - 02:00 PM',
        loginEmail: '',
        loginPassword: '',
      });
    } catch (err) {
      setAddError(err.response?.data?.message || 'Failed to register specialist doctor.');
    } finally {
      setAddingDoctor(false);
    }
  };

  const filteredDoctors = doctors.filter((d) => {
    const q = doctorSearch.toLowerCase();
    return !q || d.name?.toLowerCase().includes(q) || d.specialty?.toLowerCase().includes(q);
  });

  const filteredAppointments = appointments.filter((a) => {
    const q = appointmentSearch.toLowerCase();
    return (
      !q ||
      a.patientName?.toLowerCase().includes(q) ||
      a.doctorName?.toLowerCase().includes(q) ||
      a.bookingReference?.toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, width: '100%' }}>
      <div
        className="surface-card"
        style={{
          padding: '20px 22px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              width: 46,
              height: 46,
              borderRadius: 12,
              backgroundColor: 'var(--accent-blue-light)',
              color: 'var(--accent-blue)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Building2 size={22} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h1 style={{ fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>{hospitalName}</h1>
              <span className="badge badge-blue">Hospital Operations</span>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '4px 0 0' }}>
              Manage facility doctors, monitor scheduled consultations, and inspect clinical bed capacity.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setActiveTab('doctors')}
            className={`btn btn-sm ${activeTab === 'doctors' ? 'btn-primary' : 'btn-secondary'}`}
          >
            <Stethoscope size={14} />
            <span>Doctors ({doctors.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('appointments')}
            className={`btn btn-sm ${activeTab === 'appointments' ? 'btn-primary' : 'btn-secondary'}`}
          >
            <Calendar size={14} />
            <span>Consultations ({appointments.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('wards')}
            className={`btn btn-sm ${activeTab === 'wards' ? 'btn-primary' : 'btn-secondary'}`}
          >
            <Bed size={14} />
            <span>Departments & Beds ({departments.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setShowProfileModal(true)}
            className="btn btn-secondary btn-sm"
          >
            <UserCog size={14} />
            <span>Edit Facility</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAddError(null);
              setShowAddDoctorModal(true);
            }}
            className="btn btn-sm"
            style={{
              backgroundColor: 'var(--success-light)',
              borderColor: 'var(--success)',
              color: 'var(--success)',
            }}
          >
            <Plus size={14} />
            <span>Add Doctor</span>
          </button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={fetchHospitalData} />}

      {activeTab === 'doctors' && (
        <div className="surface-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ position: 'relative', width: '100%', maxWidth: 360 }}>
              <Search size={15} color="var(--text-dim)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="search"
                placeholder="Search doctor by name or specialty..."
                value={doctorSearch}
                onChange={(e) => setDoctorSearch(e.target.value)}
                style={{ paddingLeft: 36 }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                {filteredDoctors.length} physicians
              </span>
              <button type="button" onClick={fetchHospitalData} className="btn btn-secondary btn-sm">
                <RefreshCw size={13} className={loading ? 'spin' : ''} />
              </button>
            </div>
          </div>

          {loading ? (
            <ListSkeleton rows={3} />
          ) : filteredDoctors.length === 0 ? (
            <EmptyState
              icon={Stethoscope}
              title="No doctors registered for this facility"
              description='Click "Add Doctor" to onboard an attending specialist.'
            />
          ) : (
            <div className="doctor-list-container">
              {filteredDoctors.map((doc) => (
                <div key={doc.id} className="doctor-row">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <h3 style={{ fontSize: 15.5, fontWeight: 700, margin: 0 }}>{doc.name}</h3>
                      <StatusBadge status="CONFIRMED" label={doc.verified !== false ? 'Verified' : 'Pending'} />
                      <span className="badge badge-blue">{doc.specialty}</span>
                      {doc.qualifications && <span className="badge badge-secondary">{doc.qualifications}</span>}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                      {doc.designation || 'Consultant Specialist'}
                      {doc.experienceYears ? ` · ${doc.experienceYears} years experience` : ''}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', display: 'flex', flexWrap: 'wrap', gap: '6px 16px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Clock size={13} color="var(--text-dim)" />
                        <span>{doc.availableDays || 'Mon - Sat'} · {doc.availableTimeSlots || 'OPD Hours'}</span>
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <MapPin size={13} color="var(--text-dim)" />
                        <span>{doc.address || doc.city}</span>
                      </span>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: 11, color: 'var(--text-dim)', textTransform: 'uppercase' }}>OPD Fee</div>
                    <strong className="mono-code" style={{ fontSize: 16, color: 'var(--success)' }}>
                      ₹{doc.consultationFee || 600}
                    </strong>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'appointments' && (
        <div className="surface-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ position: 'relative', width: '100%', maxWidth: 360 }}>
              <Search size={15} color="var(--text-dim)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="search"
                placeholder="Search by patient, doctor, or booking ref..."
                value={appointmentSearch}
                onChange={(e) => setAppointmentSearch(e.target.value)}
                style={{ paddingLeft: 36 }}
              />
            </div>
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              {filteredAppointments.length} consultations
            </span>
          </div>

          {filteredAppointments.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="No consultations found"
              description="Booked appointments for this facility will appear here."
            />
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="health-table">
                <thead>
                  <tr>
                    <th>Booking Ref</th>
                    <th>Patient</th>
                    <th>Doctor</th>
                    <th>Date & Slot</th>
                    <th>Status</th>
                    <th>Pass</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAppointments.map((apt) => (
                    <tr key={apt.id}>
                      <td><code style={{ fontWeight: 700, color: 'var(--accent-blue)' }}>{apt.bookingReference}</code></td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{apt.patientName}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{apt.patientPhone}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{apt.doctorName}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{apt.doctorSpecialty}</div>
                      </td>
                      <td>
                        <div>{apt.appointmentDate}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{apt.timeSlot}</div>
                      </td>
                      <td><StatusBadge status={apt.status} /></td>
                      <td>
                        <button type="button" onClick={() => downloadAppointmentPdf(apt)} className="btn btn-secondary btn-sm">
                          <Download size={13} />
                          <span>PDF</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'wards' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 16 }}>
          {departments.length === 0 ? (
            <EmptyState icon={Bed} title="No department telemetry available" />
          ) : (
            departments.map((dept) => {
              const capacity = dept.bedCapacity ?? 0;
              const occupied = dept.currentOccupancy ?? 0;
              const rate = dept.occupancyRate ?? (capacity > 0 ? Math.round((occupied / capacity) * 100) : 0);
              return (
                <div key={dept.id} className="surface-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <h3 style={{ fontSize: 15.5, fontWeight: 700, margin: 0 }}>{dept.name}</h3>
                    <span className="badge badge-blue">{dept.code}</span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, padding: 12, backgroundColor: 'var(--bg-muted)', borderRadius: 10 }}>
                    <div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Capacity</div>
                      <div style={{ fontSize: 17, fontWeight: 800 }}>{capacity}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Occupied</div>
                      <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--accent-blue)' }}>{occupied}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Occupancy</div>
                      <div style={{ fontSize: 17, fontWeight: 800, color: rate >= 85 ? 'var(--danger)' : 'var(--success)' }}>{rate}%</div>
                    </div>
                  </div>

                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                    Department Head: <strong style={{ color: 'var(--text-main)' }}>{dept.headPhysician || 'Unassigned'}</strong>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      <Modal
        open={showAddDoctorModal}
        onClose={() => !addingDoctor && setShowAddDoctorModal(false)}
        title={`Add Specialist to ${hospitalName}`}
        subtitle="Physician Onboarding"
      >
        <form onSubmit={handleAddDoctor} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {addError && <ErrorBanner message={addError} />}

          <div>
            <label htmlFor="doc-name" style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>
              Doctor Full Name *
            </label>
            <input
              id="doc-name"
              type="text"
              placeholder="e.g. Dr. Ramesh Kumar"
              value={doctorForm.name}
              onChange={(e) => setDoctorForm({ ...doctorForm, name: e.target.value })}
              required
            />
          </div>

          <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
            <div>
              <label htmlFor="doc-spec" style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                Specialty *
              </label>
              <input
                id="doc-spec"
                type="text"
                placeholder="e.g. Cardiology"
                value={doctorForm.specialty}
                onChange={(e) => setDoctorForm({ ...doctorForm, specialty: e.target.value })}
                required
              />
            </div>

            <div>
              <label htmlFor="doc-city" style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                City *
              </label>
              <input
                id="doc-city"
                type="text"
                value={doctorForm.city}
                onChange={(e) => setDoctorForm({ ...doctorForm, city: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
            <div>
              <label htmlFor="doc-qual" style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                Qualifications
              </label>
              <input
                id="doc-qual"
                type="text"
                value={doctorForm.qualifications}
                onChange={(e) => setDoctorForm({ ...doctorForm, qualifications: e.target.value })}
              />
            </div>

            <div>
              <label htmlFor="doc-fee" style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                Consultation Fee (₹)
              </label>
              <input
                id="doc-fee"
                type="number"
                min="0"
                value={doctorForm.consultationFee}
                onChange={(e) => setDoctorForm({ ...doctorForm, consultationFee: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
            <div>
              <label htmlFor="doc-days" style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                Available Days
              </label>
              <input
                id="doc-days"
                type="text"
                value={doctorForm.availableDays}
                onChange={(e) => setDoctorForm({ ...doctorForm, availableDays: e.target.value })}
              />
            </div>

            <div>
              <label htmlFor="doc-slots" style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                OPD Timings
              </label>
              <input
                id="doc-slots"
                type="text"
                value={doctorForm.availableTimeSlots}
                onChange={(e) => setDoctorForm({ ...doctorForm, availableTimeSlots: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label htmlFor="doc-addr" style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>
              Clinic / Hospital Address
            </label>
            <input
              id="doc-addr"
              type="text"
              placeholder="Medical complex address"
              value={doctorForm.address}
              onChange={(e) => setDoctorForm({ ...doctorForm, address: e.target.value })}
            />
          </div>

          <div style={{ padding: 12, borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-band)', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--accent-blue)' }}>
              Optional: Create Connected Doctor Portal Login
            </div>
            <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
              <div>
                <label htmlFor="doc-login-email" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                  Doctor Login Email
                </label>
                <input
                  id="doc-login-email"
                  type="email"
                  placeholder="doctor@hospital.com"
                  value={doctorForm.loginEmail}
                  onChange={(e) => setDoctorForm({ ...doctorForm, loginEmail: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="doc-login-pass" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                  Temporary Password
                </label>
                <input
                  id="doc-login-pass"
                  type="password"
                  placeholder="Min 6 characters"
                  value={doctorForm.loginPassword}
                  onChange={(e) => setDoctorForm({ ...doctorForm, loginPassword: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
            <button type="button" onClick={() => setShowAddDoctorModal(false)} className="btn btn-secondary btn-sm">
              Cancel
            </button>
            <button type="submit" disabled={addingDoctor} className="btn btn-primary btn-sm">
              {addingDoctor ? 'Saving...' : 'Save Doctor'}
            </button>
          </div>
        </form>
      </Modal>

      <ProfileSettingsModal open={showProfileModal} onClose={() => setShowProfileModal(false)} />
    </div>
  );
};
