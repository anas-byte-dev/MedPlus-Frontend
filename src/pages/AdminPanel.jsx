import React, { useState, useEffect, useMemo } from 'react';
import {
  Shield,
  Users,
  Calendar,
  Building2,
  Stethoscope,
  Zap,
  Terminal,
  ExternalLink,
  Search,
  Key,
  Save,
  RefreshCw,
  Download,
  UserPlus,
} from 'lucide-react';
import API, { invalidateDoctorBootstrapCache } from '../api';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ListSkeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorBanner } from '../components/ui/StateDisplay';
import { Modal } from '../components/ui/Modal';
import { downloadAppointmentPdf } from '../utils/downloadPdf';

const GEMINI_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
  'gemini-flash-latest',
];

export const AdminPanel = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [dbUsers, setDbUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [doctorSearch, setDoctorSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('ALL');
  const [aptSearch, setAptSearch] = useState('');
  const [aptStatusFilter, setAptStatusFilter] = useState('ALL');
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');

  const [aiStatus, setAiStatus] = useState(null);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [selectedModel, setSelectedModel] = useState('gemini-2.5-flash');
  const [savingKey, setSavingKey] = useState(false);
  const [testingKey, setTestingKey] = useState(false);
  const [keyFeedback, setKeyFeedback] = useState(null);

  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);
  const [createUserError, setCreateUserError] = useState(null);
  const [newUserForm, setNewUserForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    role: 'ROLE_DOCTOR',
    hospital: '',
    city: 'Muzaffarpur',
    specialty: 'General Medicine',
    medicalLicense: '',
    consultationFee: 600,
  });

  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'https://medplus-backend-brkh.onrender.com';

  const fetchAdminData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [docsRes, aptsRes, usersRes, deptsRes, aiRes] = await Promise.all([
        API.get('/api/doctors'),
        API.get('/api/appointments'),
        API.get('/api/auth/users'),
        API.get('/api/departments'),
        API.get('/api/agent/admin-config'),
      ]);
      setDoctors(docsRes.data || []);
      setAppointments(aptsRes.data || []);
      setDbUsers(usersRes.data || []);
      setDepartments(deptsRes.data || []);
      setAiStatus(aiRes.data || null);
      if (aiRes.data?.activeModel) {
        setSelectedModel(aiRes.data.activeModel);
      }
    } catch (err) {
      console.error('Failed to load admin telemetry', err);
      setError(err.response?.data?.message || 'Unable to load administrative data. Ensure you are signed in as an administrator.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const cityHubStats = useMemo(() => {
    const map = {};
    doctors.forEach((d) => {
      const city = d.city || 'Other';
      if (!map[city]) {
        map[city] = { city, count: 0, hospitals: new Set() };
      }
      map[city].count += 1;
      if (d.hospital) map[city].hospitals.add(d.hospital);
    });
    return Object.values(map).sort((a, b) => b.count - a.count);
  }, [doctors]);

  const handleSaveApiKey = async (e) => {
    e.preventDefault();
    if (!apiKeyInput.trim() && !selectedModel) return;

    setSavingKey(true);
    setKeyFeedback(null);
    try {
      const res = await API.post('/api/agent/config', {
        apiKey: apiKeyInput.trim() || null,
        modelName: selectedModel,
      });
      setAiStatus(res.data);
      setApiKeyInput('');
      setKeyFeedback({
        type: 'success',
        message: 'Gemini AI configuration updated in backend runtime.',
      });
    } catch (err) {
      setKeyFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update Gemini configuration.',
      });
    } finally {
      setSavingKey(false);
    }
  };

  const handleTestAiConnection = async () => {
    setTestingKey(true);
    setKeyFeedback(null);
    try {
      const res = await API.post('/api/agent/chat', {
        message: 'Respond briefly confirming clinical guidance assistant availability.',
      });
      setKeyFeedback({
        type: 'success',
        message: res.data?.liveModelUsed
          ? `Live Gemini connection verified (${res.data.activeModel}).`
          : `Assistant responded in fallback mode (model: ${res.data?.activeModel || 'fallback'}).`,
      });
    } catch (err) {
      setKeyFeedback({
        type: 'error',
        message: 'AI endpoint check failed: ' + (err.response?.data?.message || err.message),
      });
    } finally {
      setTestingKey(false);
    }
  };

  const filteredDoctors = doctors.filter((d) => {
    const q = doctorSearch.toLowerCase();
    const matchesSearch =
      !q ||
      d.name?.toLowerCase().includes(q) ||
      d.specialty?.toLowerCase().includes(q) ||
      d.hospital?.toLowerCase().includes(q);
    const matchesCity = cityFilter === 'ALL' || d.city?.toLowerCase() === cityFilter.toLowerCase();
    return matchesSearch && matchesCity;
  });

  const filteredAppointments = appointments.filter((a) => {
    const q = aptSearch.toLowerCase();
    const matchesSearch =
      !q ||
      a.patientName?.toLowerCase().includes(q) ||
      a.doctorName?.toLowerCase().includes(q) ||
      a.bookingReference?.toLowerCase().includes(q);
    const matchesStatus = aptStatusFilter === 'ALL' || a.status === aptStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredDbUsers = dbUsers.filter((u) => {
    const q = userSearch.toLowerCase();
    const matchesSearch =
      !q ||
      u.fullName?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.phone?.includes(q);
    const matchesRole = userRoleFilter === 'ALL' || u.role === userRoleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, width: '100%' }}>
      <div
        className="surface-card"
        style={{
          padding: '20px 24px',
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
              backgroundColor: 'var(--warning-light)',
              color: 'var(--warning)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Shield size={22} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h1 style={{ fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                Administration Console
              </h1>
              <span className="badge badge-amber">Admin</span>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '4px 0 0' }}>
              Network directory, appointment ledger, registered accounts, and AI service status.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'doctors', label: `Doctors (${doctors.length})` },
            { id: 'appointments', label: `Appointments (${appointments.length})` },
            { id: 'users', label: `Users (${dbUsers.length})` },
            { id: 'ai-settings', label: 'AI Settings' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`btn btn-sm ${activeTab === tab.id ? 'btn-primary' : 'btn-secondary'}`}
            >
              {tab.id === 'ai-settings' && <Zap size={13} />}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={fetchAdminData} />}

      <div className="kpi-stats-grid">
        <div className="surface-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: 'var(--accent-blue-light)', color: 'var(--accent-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Stethoscope size={20} />
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Verified Doctors</div>
            <div style={{ fontSize: 21, fontWeight: 800 }}>{doctors.length}</div>
          </div>
        </div>

        <div className="surface-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: 'var(--success-light)', color: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Calendar size={20} />
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Total Appointments</div>
            <div style={{ fontSize: 21, fontWeight: 800 }}>{appointments.length}</div>
          </div>
        </div>

        <div className="surface-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: 'var(--warning-light)', color: 'var(--warning)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Users size={20} />
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Registered Accounts</div>
            <div style={{ fontSize: 21, fontWeight: 800 }}>{dbUsers.length}</div>
          </div>
        </div>

        <div className="surface-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: 'var(--bg-muted)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Building2 size={20} />
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Clinical Departments</div>
            <div style={{ fontSize: 21, fontWeight: 800 }}>{departments.length}</div>
          </div>
        </div>
      </div>

      {loading ? (
        <ListSkeleton rows={4} />
      ) : (
        <>
          {activeTab === 'overview' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: 16 }}>
              <div className="surface-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Recent Appointments</h2>
                  <button type="button" onClick={() => setActiveTab('appointments')} className="btn btn-secondary btn-sm">
                    View All
                  </button>
                </div>
                {appointments.length === 0 ? (
                  <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No appointments recorded yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {appointments.slice(0, 5).map((apt) => (
                      <div
                        key={apt.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '10px 12px',
                          backgroundColor: 'var(--bg-muted)',
                          borderRadius: 8,
                          border: '1px solid var(--border-subtle)',
                          gap: 8,
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 13 }}>{apt.patientName}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            {apt.doctorName} • {apt.appointmentDate}
                          </div>
                        </div>
                        <StatusBadge status={apt.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="surface-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Specialist Distribution by City</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {cityHubStats.map((hub) => (
                    <div
                      key={hub.city}
                      style={{
                        padding: 12,
                        backgroundColor: 'var(--bg-muted)',
                        borderRadius: 8,
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 12,
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 13.5 }}>{hub.city}</div>
                        <div
                          style={{
                            fontSize: 12,
                            color: 'var(--text-muted)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {Array.from(hub.hospitals).slice(0, 4).join(', ')}
                        </div>
                      </div>
                      <span className="badge badge-blue">{hub.count} Specialists</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'doctors' && (
            <div className="surface-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: '1 1 280px', flexWrap: 'wrap' }}>
                  <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 360 }}>
                    <Search size={15} color="var(--text-dim)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      type="search"
                      placeholder="Search doctor, hospital, or specialty..."
                      value={doctorSearch}
                      onChange={(e) => setDoctorSearch(e.target.value)}
                      style={{ paddingLeft: 36 }}
                    />
                  </div>
                  <select
                    value={cityFilter}
                    onChange={(e) => setCityFilter(e.target.value)}
                    style={{ width: 160 }}
                  >
                    <option value="ALL">All Cities</option>
                    {cityHubStats.map((h) => (
                      <option key={h.city} value={h.city}>{h.city}</option>
                    ))}
                  </select>
                </div>
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  Showing {filteredDoctors.length} of {doctors.length} doctors
                </span>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table className="health-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Doctor</th>
                      <th>Specialty</th>
                      <th>Hospital</th>
                      <th>City</th>
                      <th>Fee</th>
                      <th>OPD Hours</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDoctors.map((doc) => (
                      <tr key={doc.id}>
                        <td style={{ fontWeight: 700, color: 'var(--text-muted)' }}>#{doc.id}</td>
                        <td>
                          <div style={{ fontWeight: 700 }}>{doc.name}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{doc.qualifications}</div>
                        </td>
                        <td><span className="badge badge-blue">{doc.specialty}</span></td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{doc.hospital}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', maxWidth: 260 }}>{doc.address}</div>
                        </td>
                        <td><span className="badge badge-secondary">{doc.city}</span></td>
                        <td style={{ fontWeight: 700, color: 'var(--success)' }}>₹{doc.consultationFee}</td>
                        <td style={{ fontSize: 12 }}>
                          <div>{doc.availableDays}</div>
                          <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>{doc.availableTimeSlots}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'appointments' && (
            <div className="surface-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: '1 1 280px', flexWrap: 'wrap' }}>
                  <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 360 }}>
                    <Search size={15} color="var(--text-dim)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      type="search"
                      placeholder="Search patient, doctor, or booking ref..."
                      value={aptSearch}
                      onChange={(e) => setAptSearch(e.target.value)}
                      style={{ paddingLeft: 36 }}
                    />
                  </div>
                  <select
                    value={aptStatusFilter}
                    onChange={(e) => setAptStatusFilter(e.target.value)}
                    style={{ width: 160 }}
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="CONFIRMED">Confirmed</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </div>
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  Showing {filteredAppointments.length} appointments
                </span>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table className="health-table">
                  <thead>
                    <tr>
                      <th>Ref</th>
                      <th>Patient</th>
                      <th>Doctor</th>
                      <th>Hospital & Date</th>
                      <th>Status</th>
                      <th>Fee</th>
                      <th>Pass</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAppointments.map((apt) => (
                      <tr key={apt.id}>
                        <td><code style={{ fontWeight: 700, color: 'var(--accent-blue)' }}>{apt.bookingReference}</code></td>
                        <td>
                          <div style={{ fontWeight: 700 }}>{apt.patientName}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{apt.patientPhone || '—'}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{apt.doctorName}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{apt.doctorSpecialty}</div>
                        </td>
                        <td>
                          <div>{apt.hospital}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{apt.appointmentDate} ({apt.timeSlot})</div>
                        </td>
                        <td><StatusBadge status={apt.status} /></td>
                        <td style={{ fontWeight: 700, color: 'var(--success)' }}>₹{apt.consultationFee || 600}</td>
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
            </div>
          )}

          {activeTab === 'users' && (
            <div className="surface-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <h2 style={{ fontSize: 17, fontWeight: 800, margin: 0 }}>Registered Accounts</h2>
                  <p style={{ fontSize: 12.5, color: 'var(--text-muted)', margin: '2px 0 0' }}>
                    All user profiles stored in PostgreSQL.
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <div style={{ position: 'relative', width: 240 }}>
                    <Search size={14} color="var(--text-dim)" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      type="search"
                      placeholder="Filter by name or email..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      style={{ paddingLeft: 32 }}
                    />
                  </div>
                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    style={{ width: 150 }}
                  >
                    <option value="ALL">All Roles</option>
                    <option value="ROLE_PATIENT">Patient</option>
                    <option value="ROLE_DOCTOR">Doctor</option>
                    <option value="ROLE_HOSPITAL">Hospital</option>
                    <option value="ROLE_ADMIN">Admin</option>
                  </select>
                  <button type="button" onClick={fetchAdminData} className="btn btn-secondary btn-sm" aria-label="Refresh users">
                    <RefreshCw size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCreateUserError(null);
                      setShowAddUserModal(true);
                    }}
                    className="btn btn-primary btn-sm"
                  >
                    <UserPlus size={13} />
                    <span>Provision Account</span>
                  </button>
                </div>
              </div>

              {filteredDbUsers.length === 0 ? (
                <EmptyState icon={Users} title="No matching users found" />
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table className="health-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Phone</th>
                        <th>Facility / Department</th>
                        <th>License / ID</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredDbUsers.map((u) => (
                        <tr key={u.id}>
                          <td style={{ fontWeight: 700 }}>{u.fullName}</td>
                          <td><code style={{ fontSize: 12 }}>{u.email}</code></td>
                          <td><StatusBadge status={u.role} /></td>
                          <td style={{ fontSize: 12.5 }}>{u.phone || '—'}</td>
                          <td style={{ fontSize: 12.5 }}>{u.hospital || u.departmentName || '—'}</td>
                          <td style={{ fontSize: 12 }}>{u.medicalLicense || (u.doctorId ? `#DOC-${u.doctorId}` : '—')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'ai-settings' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: 20 }}>
              <div className="surface-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: 'var(--warning-light)', color: 'var(--warning)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Key size={20} />
                  </div>
                  <div>
                    <h2 style={{ fontSize: 16.5, fontWeight: 800, margin: 0 }}>Gemini AI Service Status</h2>
                    <p style={{ fontSize: 12.5, color: 'var(--text-muted)', margin: '2px 0 0' }}>
                      Credentials are kept server-side; only masked status is displayed.
                    </p>
                  </div>
                </div>

                <div style={{ padding: 14, borderRadius: 10, backgroundColor: 'var(--bg-muted)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Key Status:</span>
                    <strong>{aiStatus?.configured ? aiStatus.maskedKey : 'Not Configured'}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Connection:</span>
                    <StatusBadge
                      status={aiStatus?.liveConnected ? 'CONFIRMED' : 'PENDING'}
                      label={aiStatus?.liveConnected ? 'Live Gemini Connected' : 'Fallback Mode'}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Active Model:</span>
                    <code>{selectedModel}</code>
                  </div>
                  {aiStatus?.lastError && (
                    <div style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4 }}>
                      Last diagnostic: {aiStatus.lastError}
                    </div>
                  )}
                </div>

                {keyFeedback && (
                  <div
                    role="status"
                    style={{
                      padding: '10px 14px',
                      borderRadius: 8,
                      fontSize: 12.5,
                      backgroundColor: keyFeedback.type === 'success' ? 'var(--success-light)' : 'var(--danger-light)',
                      color: keyFeedback.type === 'success' ? 'var(--success)' : 'var(--danger)',
                      border: `1px solid ${keyFeedback.type === 'success' ? 'var(--success)' : 'var(--danger)'}`,
                    }}
                  >
                    {keyFeedback.message}
                  </div>
                )}

                <form onSubmit={handleSaveApiKey} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div>
                    <label htmlFor="admin-gemini-key" style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                      Rotate Gemini API Key (optional)
                    </label>
                    <input
                      id="admin-gemini-key"
                      type="password"
                      autoComplete="off"
                      placeholder="Paste new Gemini API key to replace server key..."
                      value={apiKeyInput}
                      onChange={(e) => setApiKeyInput(e.target.value)}
                    />
                  </div>

                  <div>
                    <label htmlFor="admin-gemini-model" style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                      Gemini Model
                    </label>
                    <select
                      id="admin-gemini-model"
                      value={selectedModel}
                      onChange={(e) => setSelectedModel(e.target.value)}
                    >
                      {(aiStatus?.availableModels?.length ? aiStatus.availableModels : GEMINI_MODELS).map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>

                  <div style={{ display: 'flex', gap: 10 }}>
                    <button type="submit" disabled={savingKey} className="btn btn-primary btn-sm" style={{ flex: 1 }}>
                      <Save size={14} />
                      <span>{savingKey ? 'Saving...' : 'Update Configuration'}</span>
                    </button>
                    <button type="button" onClick={handleTestAiConnection} disabled={testingKey} className="btn btn-secondary btn-sm">
                      <RefreshCw size={14} className={testingKey ? 'spin' : ''} />
                      <span>{testingKey ? 'Testing...' : 'Test'}</span>
                    </button>
                  </div>
                </form>
              </div>

              <div className="surface-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: 'var(--bg-muted)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Terminal size={20} />
                  </div>
                  <div>
                    <h2 style={{ fontSize: 16.5, fontWeight: 800, margin: 0 }}>API & Diagnostics</h2>
                    <p style={{ fontSize: 12.5, color: 'var(--text-muted)', margin: '2px 0 0' }}>
                      Backend endpoints and OpenAPI documentation.
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ padding: 14, backgroundColor: 'var(--bg-muted)', borderRadius: 10, border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13.5 }}>Swagger REST API Docs</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Interactive OpenAPI specification for backend endpoints</div>
                    </div>
                    <a href={`${apiBaseUrl}/swagger-ui.html`} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                      <span>Open</span>
                      <ExternalLink size={12} />
                    </a>
                  </div>

                  <div style={{ padding: 14, backgroundColor: 'var(--bg-muted)', borderRadius: 10, border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13.5 }}>Service Health Endpoint</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Check backend uptime and database connection status</div>
                    </div>
                    <a href={`${apiBaseUrl}/api/health`} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                      <span>Inspect</span>
                      <ExternalLink size={12} />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      <Modal
        open={showAddUserModal}
        onClose={() => !creatingUser && setShowAddUserModal(false)}
        title="Provision Clinical or Admin Account"
        subtitle="System Administrator Controls"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setCreatingUser(true);
            setCreateUserError(null);
            try {
              const res = await API.post('/api/auth/admin/users', newUserForm);
              setDbUsers((prev) => [res.data, ...prev]);
              if (newUserForm.role === 'ROLE_DOCTOR') {
                invalidateDoctorBootstrapCache();
              }
              setShowAddUserModal(false);
              setNewUserForm({
                fullName: '',
                email: '',
                password: '',
                phone: '',
                role: 'ROLE_DOCTOR',
                hospital: '',
                city: 'Muzaffarpur',
                specialty: 'General Medicine',
                medicalLicense: '',
                consultationFee: 600,
              });
            } catch (err) {
              setCreateUserError(err.response?.data?.message || 'Unable to provision account.');
            } finally {
              setCreatingUser(false);
            }
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          {createUserError && <ErrorBanner message={createUserError} />}

          <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
            <div>
              <label htmlFor="adm-role" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                Account Role *
              </label>
              <select
                id="adm-role"
                value={newUserForm.role}
                onChange={(e) => setNewUserForm((p) => ({ ...p, role: e.target.value }))}
              >
                <option value="ROLE_DOCTOR">Doctor (Linked Directory)</option>
                <option value="ROLE_HOSPITAL">Hospital Facility</option>
                <option value="ROLE_PATIENT">Patient</option>
                <option value="ROLE_TRIAGE_NURSE">Triage Nurse</option>
                <option value="ROLE_ADMIN">Administrator</option>
              </select>
            </div>
            <div>
              <label htmlFor="adm-name" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                Full Name *
              </label>
              <input
                id="adm-name"
                type="text"
                required
                value={newUserForm.fullName}
                onChange={(e) => setNewUserForm((p) => ({ ...p, fullName: e.target.value }))}
              />
            </div>
          </div>

          <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
            <div>
              <label htmlFor="adm-email" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                Email *
              </label>
              <input
                id="adm-email"
                type="email"
                required
                value={newUserForm.email}
                onChange={(e) => setNewUserForm((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <div>
              <label htmlFor="adm-pass" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                Password *
              </label>
              <input
                id="adm-pass"
                type="password"
                minLength={6}
                required
                value={newUserForm.password}
                onChange={(e) => setNewUserForm((p) => ({ ...p, password: e.target.value }))}
              />
            </div>
          </div>

          <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
            <div>
              <label htmlFor="adm-phone" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                Phone
              </label>
              <input
                id="adm-phone"
                type="tel"
                value={newUserForm.phone}
                onChange={(e) => setNewUserForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
            <div>
              <label htmlFor="adm-lic" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                License / Reg ID
              </label>
              <input
                id="adm-lic"
                type="text"
                value={newUserForm.medicalLicense}
                onChange={(e) => setNewUserForm((p) => ({ ...p, medicalLicense: e.target.value }))}
              />
            </div>
          </div>

          {(newUserForm.role === 'ROLE_DOCTOR' || newUserForm.role === 'ROLE_HOSPITAL') && (
            <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
              <div>
                <label htmlFor="adm-hosp" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                  Hospital / Clinic {newUserForm.role === 'ROLE_HOSPITAL' ? '*' : ''}
                </label>
                <input
                  id="adm-hosp"
                  type="text"
                  required={newUserForm.role === 'ROLE_HOSPITAL'}
                  value={newUserForm.hospital}
                  onChange={(e) => setNewUserForm((p) => ({ ...p, hospital: e.target.value }))}
                />
              </div>
              <div>
                <label htmlFor="adm-city" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                  City
                </label>
                <input
                  id="adm-city"
                  type="text"
                  value={newUserForm.city}
                  onChange={(e) => setNewUserForm((p) => ({ ...p, city: e.target.value }))}
                />
              </div>
            </div>
          )}

          {newUserForm.role === 'ROLE_DOCTOR' && (
            <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
              <div>
                <label htmlFor="adm-spec" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                  Specialty
                </label>
                <input
                  id="adm-spec"
                  type="text"
                  value={newUserForm.specialty}
                  onChange={(e) => setNewUserForm((p) => ({ ...p, specialty: e.target.value }))}
                />
              </div>
              <div>
                <label htmlFor="adm-fee" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                  OPD Fee (₹)
                </label>
                <input
                  id="adm-fee"
                  type="number"
                  min={0}
                  value={newUserForm.consultationFee}
                  onChange={(e) => setNewUserForm((p) => ({ ...p, consultationFee: Number(e.target.value) }))}
                />
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
            <button type="button" onClick={() => setShowAddUserModal(false)} className="btn btn-secondary btn-sm">
              Cancel
            </button>
            <button type="submit" disabled={creatingUser} className="btn btn-primary btn-sm">
              {creatingUser ? 'Provisioning...' : 'Create Account'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
