import React, { useState, useEffect } from 'react';
import {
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
  Pencil,
  Trash2,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import API, { invalidateDoctorBootstrapCache } from '../api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/ui/StatusBadge';
import { AvatarBox } from '../components/ui/AvatarBox';
import { PhotoUploadField } from '../components/ui/PhotoUploadField';
import { ListSkeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorBanner } from '../components/ui/StateDisplay';
import { Modal } from '../components/ui/Modal';
import { ProfileSettingsModal } from '../components/ui/ProfileSettingsModal';
import { LocationCascadeSelect } from '../components/ui/LocationCascadeSelect';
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
  const [editingDoctor, setEditingDoctor] = useState(null);
  const [savingDoctorEdit, setSavingDoctorEdit] = useState(false);
  const [editError, setEditError] = useState(null);
  const [busyAptId, setBusyAptId] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [addingDoctor, setAddingDoctor] = useState(false);
  const [addError, setAddError] = useState(null);
  const [doctorForm, setDoctorForm] = useState({
    name: '',
    specialty: 'General Medicine',
    country: 'India',
    state: 'Bihar',
    city: 'Muzaffarpur',
    hospital: hospitalName,
    address: '',
    designation: 'Consultant Specialist',
    qualifications: 'MBBS, MD',
    experienceYears: 10,
    consultationFee: 700,
    availableDays: 'Mon - Sat',
    availableTimeSlots: '10:00 AM - 02:00 PM',
    imageUrl: '',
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
          country: doctorForm.country,
          state: doctorForm.state,
          city: doctorForm.city,
          address: doctorForm.address,
          specialty: doctorForm.specialty,
          designation: doctorForm.designation,
          qualifications: doctorForm.qualifications,
          experienceYears: doctorForm.experienceYears,
          consultationFee: doctorForm.consultationFee,
          availableDays: doctorForm.availableDays,
          availableTimeSlots: doctorForm.availableTimeSlots,
          avatarUrl: doctorForm.imageUrl || undefined,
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
        country: 'India',
        state: 'Bihar',
        city: 'Muzaffarpur',
        hospital: hospitalName,
        address: '',
        designation: 'Consultant Specialist',
        qualifications: 'MBBS, MD',
        experienceYears: 10,
        consultationFee: 700,
        availableDays: 'Mon - Sat',
        availableTimeSlots: '10:00 AM - 02:00 PM',
        imageUrl: '',
        loginEmail: '',
        loginPassword: '',
      });
    } catch (err) {
      setAddError(err.response?.data?.message || 'Failed to register specialist doctor.');
    } finally {
      setAddingDoctor(false);
    }
  };

  const handleRemoveDoctor = async (doc) => {
    if (!window.confirm(`Remove ${doc.name} from ${hospitalName}?`)) return;
    try {
      await API.delete(`/api/doctors/${doc.id}`);
      setDoctors((prev) => prev.filter((d) => d.id !== doc.id));
      invalidateDoctorBootstrapCache();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to remove doctor.');
    }
  };

  const handleSaveDoctorEdit = async (e) => {
    e.preventDefault();
    if (!editingDoctor) return;
    setSavingDoctorEdit(true);
    setEditError(null);
    try {
      const res = await API.patch(`/api/doctors/${editingDoctor.id}`, {
        name: editingDoctor.name,
        specialty: editingDoctor.specialty,
        qualifications: editingDoctor.qualifications,
        consultationFee: Number(editingDoctor.consultationFee || 600),
        availableDays: editingDoctor.availableDays,
        availableTimeSlots: editingDoctor.availableTimeSlots,
        address: editingDoctor.address,
        country: editingDoctor.country || 'India',
        state: editingDoctor.state || '',
        city: editingDoctor.city,
        imageUrl: editingDoctor.imageUrl ?? '',
      });
      setDoctors((prev) => prev.map((d) => (d.id === editingDoctor.id ? res.data : d)));
      invalidateDoctorBootstrapCache();
      setEditingDoctor(null);
    } catch (err) {
      setEditError(err.response?.data?.message || 'Failed to update doctor.');
    } finally {
      setSavingDoctorEdit(false);
    }
  };

  const handleHospitalAptStatus = async (aptId, nextStatus) => {
    setBusyAptId(aptId);
    try {
      const res = await API.patch(`/api/appointments/${aptId}/status`, { status: nextStatus });
      setAppointments((prev) => prev.map((a) => (a.id === aptId ? res.data : a)));
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update consultation status.');
    } finally {
      setBusyAptId(null);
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
        style={{
          paddingBottom: 18,
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <AvatarBox
            src={user?.avatarUrl}
            name={hospitalName}
            size={50}
            radius="10px"
            fontSize={18}
          />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--accent-blue)' }}>
                Hospital Operations Console
              </span>
            </div>
            <h1 className="display-heading" style={{ fontSize: 'clamp(1.5rem, 2.5vw, 1.95rem)', margin: 0 }}>{hospitalName}</h1>
            <p style={{ fontSize: 13.5, color: 'var(--text-muted)', margin: '4px 0 0' }}>
              Onboard or remove facility doctors, manage OPD consultations, and inspect clinical bed capacity.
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
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, minWidth: 0 }}>
                    <AvatarBox src={doc.imageUrl} name={doc.name} size={44} radius="8px" fontSize={15} />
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
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8, flexShrink: 0 }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 11, color: 'var(--text-dim)', textTransform: 'uppercase' }}>OPD Fee</div>
                      <strong className="mono-code" style={{ fontSize: 16, color: 'var(--success)' }}>
                        ₹{doc.consultationFee || 600}
                      </strong>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        onClick={() => {
                          setEditError(null);
                          setEditingDoctor({ ...doc });
                        }}
                        className="btn btn-secondary btn-sm"
                      >
                        <Pencil size={12} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveDoctor(doc)}
                        className="btn btn-secondary btn-sm"
                        style={{ color: 'var(--danger)' }}
                      >
                        <Trash2 size={12} />
                        <span>Remove</span>
                      </button>
                    </div>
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
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {apt.status === 'CONFIRMED' && (
                            <>
                              <button
                                type="button"
                                disabled={busyAptId === apt.id}
                                onClick={() => handleHospitalAptStatus(apt.id, 'COMPLETED')}
                                className="btn btn-secondary btn-sm"
                                style={{ color: 'var(--success)' }}
                                title="Mark Completed"
                              >
                                <CheckCircle2 size={13} />
                              </button>
                              <button
                                type="button"
                                disabled={busyAptId === apt.id}
                                onClick={() => handleHospitalAptStatus(apt.id, 'CANCELLED')}
                                className="btn btn-secondary btn-sm"
                                style={{ color: 'var(--danger)' }}
                                title="Cancel & Reopen Slot"
                              >
                                <XCircle size={13} />
                              </button>
                            </>
                          )}
                          <button type="button" onClick={() => downloadAppointmentPdf(apt)} className="btn btn-secondary btn-sm">
                            <Download size={13} />
                            <span>PDF</span>
                          </button>
                        </div>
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

          <PhotoUploadField
            value={doctorForm.imageUrl || ''}
            onChange={(url) => setDoctorForm((prev) => ({ ...prev, imageUrl: url }))}
            name={doctorForm.name}
            label="Doctor Profile Photo (optional)"
          />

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

          <LocationCascadeSelect
            country={doctorForm.country}
            state={doctorForm.state}
            city={doctorForm.city}
            onChange={({ country, state, city }) => setDoctorForm((p) => ({ ...p, country, state, city }))}
          />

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

      <Modal
        open={Boolean(editingDoctor)}
        onClose={() => !savingDoctorEdit && setEditingDoctor(null)}
        title={`Edit ${editingDoctor?.name || 'Specialist'}`}
        subtitle={hospitalName}
      >
        {editingDoctor && (
          <form onSubmit={handleSaveDoctorEdit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {editError && <ErrorBanner message={editError} />}
            <PhotoUploadField
              value={editingDoctor.imageUrl || ''}
              onChange={(url) => setEditingDoctor((p) => ({ ...p, imageUrl: url }))}
              name={editingDoctor.name}
              label="Doctor Profile Photo (optional)"
            />
            <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
              <div>
                <label htmlFor="ed-doc-name" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>Name *</label>
                <input
                  id="ed-doc-name"
                  type="text"
                  required
                  value={editingDoctor.name || ''}
                  onChange={(e) => setEditingDoctor((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div>
                <label htmlFor="ed-doc-spec" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>Specialty *</label>
                <input
                  id="ed-doc-spec"
                  type="text"
                  required
                  value={editingDoctor.specialty || ''}
                  onChange={(e) => setEditingDoctor((p) => ({ ...p, specialty: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
              <div>
                <label htmlFor="ed-doc-qual" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>Qualifications</label>
                <input
                  id="ed-doc-qual"
                  type="text"
                  value={editingDoctor.qualifications || ''}
                  onChange={(e) => setEditingDoctor((p) => ({ ...p, qualifications: e.target.value }))}
                />
              </div>
              <div>
                <label htmlFor="ed-doc-fee" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>OPD Fee (₹)</label>
                <input
                  id="ed-doc-fee"
                  type="number"
                  min={0}
                  value={editingDoctor.consultationFee ?? 600}
                  onChange={(e) => setEditingDoctor((p) => ({ ...p, consultationFee: Number(e.target.value) }))}
                />
              </div>
            </div>
            <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
              <div>
                <label htmlFor="ed-doc-days" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>Available Days</label>
                <input
                  id="ed-doc-days"
                  type="text"
                  value={editingDoctor.availableDays || ''}
                  onChange={(e) => setEditingDoctor((p) => ({ ...p, availableDays: e.target.value }))}
                />
              </div>
              <div>
                <label htmlFor="ed-doc-slots" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>OPD Hours</label>
                <input
                  id="ed-doc-slots"
                  type="text"
                  value={editingDoctor.availableTimeSlots || ''}
                  onChange={(e) => setEditingDoctor((p) => ({ ...p, availableTimeSlots: e.target.value }))}
                />
              </div>
            </div>
            <LocationCascadeSelect
              country={editingDoctor.country || 'India'}
              state={editingDoctor.state || ''}
              city={editingDoctor.city || ''}
              onChange={({ country, state, city }) => setEditingDoctor((p) => ({ ...p, country, state, city }))}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
              <button type="button" onClick={() => setEditingDoctor(null)} className="btn btn-secondary btn-sm">Cancel</button>
              <button type="submit" disabled={savingDoctorEdit} className="btn btn-primary btn-sm">
                {savingDoctorEdit ? 'Saving...' : 'Save Doctor'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
