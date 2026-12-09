import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Building2,
  Stethoscope,
  Zap,
  ExternalLink,
  Search,
  Save,
  RefreshCw,
  Download,
  UserPlus,
  Trash2,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Pencil,
  Ban,
  Unlock,
  UserCog,
} from 'lucide-react';
import API, { invalidateDoctorBootstrapCache } from '../api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/ui/StatusBadge';
import { AvatarBox } from '../components/ui/AvatarBox';
import { PhotoUploadField } from '../components/ui/PhotoUploadField';
import { ProfileSettingsModal } from '../components/ui/ProfileSettingsModal';
import { ListSkeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorBanner } from '../components/ui/StateDisplay';
import { Modal } from '../components/ui/Modal';
import { LocationCascadeSelect } from '../components/ui/LocationCascadeSelect';
import { downloadAppointmentPdf } from '../utils/downloadPdf';

const GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3.8-flash',
  'gemini-flash-latest',
];

const USERS_PER_PAGE = 15;

const formatShortDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' });
};

export const AdminPanel = () => {
  const { user: currentAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [dbUsers, setDbUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [busyKey, setBusyKey] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null); // { type: 'user'|'doctor'|'appointment'|'department'|'hospital', id, label }
  const [editingUser, setEditingUser] = useState(null);
  const [savingUserEdit, setSavingUserEdit] = useState(false);
  const [editUserError, setEditUserError] = useState(null);
  const [editingDoctor, setEditingDoctor] = useState(null);
  const [savingDoctorEdit, setSavingDoctorEdit] = useState(false);
  const [editDoctorError, setEditDoctorError] = useState(null);

  const [doctorSearch, setDoctorSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('ALL');
  const [aptSearch, setAptSearch] = useState('');
  const [aptStatusFilter, setAptStatusFilter] = useState('ALL');
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const [userStatusFilter, setUserStatusFilter] = useState('ALL');
  const [userPage, setUserPage] = useState(1);

  const [aiStatus, setAiStatus] = useState(null);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [selectedModel, setSelectedModel] = useState('gemini-3.5-flash-lite');
  const [savingKey, setSavingKey] = useState(false);
  const [testingKey, setTestingKey] = useState(false);
  const [keyFeedback, setKeyFeedback] = useState(null);

  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);
  const [createUserError, setCreateUserError] = useState(null);
  const [newUserForm, setNewUserForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    role: 'ROLE_DOCTOR',
    hospital: '',
    country: 'India',
    state: 'Bihar',
    city: 'Muzaffarpur',
    specialty: 'General Medicine',
    medicalLicense: '',
    consultationFee: 600,
    avatarUrl: '',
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

  const hospitalGroups = useMemo(() => {
    const map = {};
    doctors.forEach((d) => {
      const name = (d.hospital || '').trim();
      if (!name) return;
      const key = name.toLowerCase();
      if (!map[key]) {
        map[key] = { name, cities: new Set(), doctorCount: 0, accounts: [] };
      }
      map[key].doctorCount += 1;
      if (d.city) map[key].cities.add(d.city);
    });
    dbUsers
      .filter((u) => u.role === 'ROLE_HOSPITAL' && u.hospital)
      .forEach((u) => {
        const name = u.hospital.trim();
        const key = name.toLowerCase();
        if (!map[key]) {
          map[key] = { name, cities: new Set(), doctorCount: 0, accounts: [] };
        }
        map[key].accounts.push(u);
      });
    return Object.values(map).sort((a, b) => b.doctorCount - a.doctorCount || a.name.localeCompare(b.name));
  }, [doctors, dbUsers]);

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
      u.phone?.toLowerCase().includes(q) ||
      u.hospital?.toLowerCase().includes(q);
    const matchesRole = userRoleFilter === 'ALL' || u.role === userRoleFilter;
    const matchesStatus =
      userStatusFilter === 'ALL'
      || (userStatusFilter === 'ACTIVE' && !u.blocked)
      || (userStatusFilter === 'BLOCKED' && Boolean(u.blocked));
    return matchesSearch && matchesRole && matchesStatus;
  });

  const totalUserPages = Math.max(1, Math.ceil(filteredDbUsers.length / USERS_PER_PAGE));
  const safeUserPage = Math.min(userPage, totalUserPages);
  const paginatedDbUsers = filteredDbUsers.slice(
    (safeUserPage - 1) * USERS_PER_PAGE,
    safeUserPage * USERS_PER_PAGE
  );

  const handleToggleUserBlocked = async (u) => {
    setBusyKey(`user-block-${u.id}`);
    setActionError(null);
    try {
      const res = await API.patch(`/api/auth/admin/users/${u.id}/status`, {
        blocked: !u.blocked,
      });
      setDbUsers((prev) => prev.map((item) => (item.id === u.id ? res.data : item)));
    } catch (err) {
      setActionError(err.response?.data?.message || 'Unable to update user account status.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleToggleDoctorVerify = async (doc) => {
    setBusyKey(`verify-doc-${doc.id}`);
    setActionError(null);
    try {
      const nextVerified = doc.verified === false;
      const res = await API.patch(`/api/doctors/${doc.id}/verify`, { verified: nextVerified });
      setDoctors((prev) => prev.map((d) => (d.id === doc.id ? res.data : d)));
      invalidateDoctorBootstrapCache();
    } catch (err) {
      setActionError(err.response?.data?.message || 'Unable to update verification status.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleAdminAppointmentStatus = async (aptId, nextStatus) => {
    setBusyKey(`apt-status-${aptId}`);
    setActionError(null);
    try {
      const res = await API.patch(`/api/appointments/${aptId}/status`, { status: nextStatus });
      setAppointments((prev) => prev.map((a) => (a.id === aptId ? res.data : a)));
    } catch (err) {
      setActionError(err.response?.data?.message || 'Unable to update appointment status.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleAdminRoleChange = async (userId, nextRole) => {
    setBusyKey(`user-role-${userId}`);
    setActionError(null);
    try {
      const res = await API.patch(`/api/auth/admin/users/${userId}/role`, { role: nextRole });
      setDbUsers((prev) => prev.map((u) => (u.id === userId ? res.data : u)));
    } catch (err) {
      setActionError(err.response?.data?.message || 'Unable to change user role.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const { type, id } = confirmDelete;
    setBusyKey(`delete-${type}-${id}`);
    setActionError(null);
    try {
      if (type === 'doctor') {
        await API.delete(`/api/doctors/${id}`);
        setDoctors((prev) => prev.filter((d) => d.id !== id));
        setDbUsers((prev) => prev.map((u) => (u.doctorId === id ? { ...u, doctorId: null } : u)));
        invalidateDoctorBootstrapCache();
      } else if (type === 'user') {
        await API.delete(`/api/auth/users/${id}`);
        setDbUsers((prev) => prev.filter((u) => u.id !== id));
      } else if (type === 'appointment') {
        await API.delete(`/api/appointments/${id}`);
        setAppointments((prev) => prev.filter((a) => a.id !== id));
      } else if (type === 'department') {
        await API.delete(`/api/departments/${id}`);
        setDepartments((prev) => prev.filter((dept) => dept.id !== id));
      } else if (type === 'hospital') {
        await API.delete('/api/auth/admin/hospitals', {
          params: { hospital: id, removeDoctors: true },
        });
        invalidateDoctorBootstrapCache();
        await fetchAdminData();
      }
      setConfirmDelete(null);
    } catch (err) {
      setActionError(err.response?.data?.message || `Unable to remove ${type}.`);
    } finally {
      setBusyKey(null);
    }
  };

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
            src={currentAdmin?.avatarUrl}
            name={currentAdmin?.fullName || 'Anas Admin'}
            size={50}
            radius="10px"
            fontSize={18}
          />
          <div>
            <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--warning)' }}>
              Full Administrative Authority
            </span>
            <h1 className="display-heading" style={{ fontSize: 'clamp(1.5rem, 2.5vw, 1.95rem)', margin: '2px 0 0' }}>
              Administration Console
            </h1>
            <p style={{ fontSize: 13.5, color: 'var(--text-muted)', margin: '4px 0 0' }}>
              Manage all hospitals, doctors, patients, user credentials, appointments, departments, and AI config.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setShowProfileModal(true)}
            className="btn btn-sm btn-secondary"
          >
            <UserCog size={13} />
            <span>Profile & Photo</span>
          </button>
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'hospitals', label: `Hospitals (${hospitalGroups.length})` },
            { id: 'doctors', label: `Doctors (${doctors.length})` },
            { id: 'appointments', label: `Appointments (${appointments.length})` },
            { id: 'users', label: `Users & Credentials (${dbUsers.length})` },
            { id: 'departments', label: `Departments (${departments.length})` },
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
      {actionError && <ErrorBanner message={actionError} />}

      <div
        className="surface-card"
        style={{
          padding: '14px 20px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: 14,
        }}
      >
        <div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>Doctors</div>
          <div className="mono-code" style={{ fontSize: 21, fontWeight: 700 }}>{doctors.length}</div>
        </div>
        <div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>Hospitals / Clinics</div>
          <div className="mono-code" style={{ fontSize: 21, fontWeight: 700 }}>{hospitalGroups.length}</div>
        </div>
        <div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>Appointments</div>
          <div className="mono-code" style={{ fontSize: 21, fontWeight: 700, color: 'var(--success)' }}>{appointments.length}</div>
        </div>
        <div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>Registered Accounts</div>
          <div className="mono-code" style={{ fontSize: 21, fontWeight: 700, color: 'var(--accent-blue)' }}>{dbUsers.length}</div>
        </div>
        <div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>Departments</div>
          <div className="mono-code" style={{ fontSize: 21, fontWeight: 700 }}>{departments.length}</div>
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

          {activeTab === 'hospitals' && (
            <div className="surface-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <h2 style={{ fontSize: 17, fontWeight: 800, margin: 0 }}>Hospitals &amp; Clinics Network</h2>
                  <p style={{ fontSize: 12.5, color: 'var(--text-muted)', margin: '2px 0 0' }}>
                    Add or remove hospitals, view hospital login emails, and see connected specialist counts.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCreateUserError(null);
                    setNewUserForm((p) => ({ ...p, role: 'ROLE_HOSPITAL' }));
                    setShowAddUserModal(true);
                  }}
                  className="btn btn-primary btn-sm"
                >
                  <Building2 size={14} />
                  <span>Add Hospital</span>
                </button>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table className="health-table">
                  <thead>
                    <tr>
                      <th>Hospital / Clinic</th>
                      <th>Cities</th>
                      <th>Doctors</th>
                      <th>Hospital Login Email(s)</th>
                      <th>Admin Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hospitalGroups.map((hosp) => (
                      <tr key={hosp.name}>
                        <td style={{ fontWeight: 700 }}>{hosp.name}</td>
                        <td style={{ fontSize: 12.5 }}>{Array.from(hosp.cities).join(', ') || '—'}</td>
                        <td className="mono-code" style={{ fontWeight: 700 }}>{hosp.doctorCount}</td>
                        <td>
                          {hosp.accounts.length === 0 ? (
                            <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>No login linked yet</span>
                          ) : (
                            hosp.accounts.map((acc) => (
                              <div key={acc.id} style={{ fontSize: 12 }}>
                                <code style={{ color: 'var(--accent-blue)' }}>{acc.email}</code>
                              </div>
                            ))
                          )}
                        </td>
                        <td>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete({ type: 'hospital', id: hosp.name, label: `${hosp.name} (and its ${hosp.doctorCount} linked doctor entries)` })}
                            className="btn btn-secondary btn-sm"
                            style={{ color: 'var(--danger)' }}
                          >
                            <Trash2 size={13} />
                            <span>Remove Hospital</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                    Showing {filteredDoctors.length} of {doctors.length} doctors
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCreateUserError(null);
                      setNewUserForm((p) => ({ ...p, role: 'ROLE_DOCTOR' }));
                      setShowAddUserModal(true);
                    }}
                    className="btn btn-primary btn-sm"
                  >
                    <Stethoscope size={13} />
                    <span>Add Doctor</span>
                  </button>
                </div>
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
                      <th>Status</th>
                      <th>Admin Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDoctors.map((doc) => (
                      <tr key={doc.id}>
                        <td style={{ fontWeight: 700, color: 'var(--text-muted)' }}>#{doc.id}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <AvatarBox src={doc.imageUrl} name={doc.name} size={34} radius="7px" fontSize={12} />
                            <div>
                              <div style={{ fontWeight: 700 }}>{doc.name}</div>
                              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{doc.qualifications}</div>
                            </div>
                          </div>
                        </td>
                        <td><span className="badge badge-blue">{doc.specialty}</span></td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{doc.hospital}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', maxWidth: 220 }}>{doc.address}</div>
                        </td>
                        <td><span className="badge badge-secondary">{doc.city}</span></td>
                        <td className="mono-code" style={{ fontWeight: 700, color: 'var(--success)' }}>₹{doc.consultationFee}</td>
                        <td>
                          <StatusBadge
                            status={doc.verified !== false ? 'CONFIRMED' : 'PENDING'}
                            label={doc.verified !== false ? 'Verified' : 'Unverified'}
                          />
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              onClick={() => {
                                setEditDoctorError(null);
                                setEditingDoctor({ ...doc });
                              }}
                              className="btn btn-secondary btn-sm"
                              title="Edit doctor details"
                            >
                              <Pencil size={13} />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyKey === `verify-doc-${doc.id}`}
                              onClick={() => handleToggleDoctorVerify(doc)}
                              className="btn btn-secondary btn-sm"
                              title={doc.verified !== false ? 'Mark unverified' : 'Verify specialist'}
                            >
                              <ShieldCheck size={13} />
                              <span>{doc.verified !== false ? 'Unverify' : 'Verify'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelete({ type: 'doctor', id: doc.id, label: doc.name })}
                              className="btn btn-secondary btn-sm"
                              style={{ color: 'var(--danger)' }}
                              title="Remove doctor from directory"
                            >
                              <Trash2 size={13} />
                              <span>Remove</span>
                            </button>
                          </div>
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
                      <th>Actions</th>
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
                        <td className="mono-code" style={{ fontWeight: 700, color: 'var(--success)' }}>₹{apt.consultationFee || 600}</td>
                        <td>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            <button type="button" onClick={() => downloadAppointmentPdf(apt)} className="btn btn-secondary btn-sm" title="Download PDF Pass">
                              <Download size={13} />
                            </button>
                            {apt.status === 'CONFIRMED' && (
                              <>
                                <button
                                  type="button"
                                  disabled={busyKey === `apt-status-${apt.id}`}
                                  onClick={() => handleAdminAppointmentStatus(apt.id, 'COMPLETED')}
                                  className="btn btn-secondary btn-sm"
                                  style={{ color: 'var(--success)' }}
                                  title="Mark completed"
                                >
                                  <CheckCircle2 size={13} />
                                </button>
                                <button
                                  type="button"
                                  disabled={busyKey === `apt-status-${apt.id}`}
                                  onClick={() => handleAdminAppointmentStatus(apt.id, 'CANCELLED')}
                                  className="btn btn-secondary btn-sm"
                                  style={{ color: 'var(--warning)' }}
                                  title="Cancel and reopen slot"
                                >
                                  <XCircle size={13} />
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => setConfirmDelete({ type: 'appointment', id: apt.id, label: apt.bookingReference })}
                              className="btn btn-secondary btn-sm"
                              style={{ color: 'var(--danger)' }}
                              title="Permanently delete appointment"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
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
                    Manage roles, active/blocked status, activity timestamps, and secure password resets (passwords are strictly hashed and never displayed).
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <div style={{ position: 'relative', width: 220 }}>
                    <Search size={14} color="var(--text-dim)" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      type="search"
                      placeholder="Search name, email, phone..."
                      value={userSearch}
                      onChange={(e) => { setUserSearch(e.target.value); setUserPage(1); }}
                      style={{ paddingLeft: 32 }}
                    />
                  </div>
                  <select
                    aria-label="Filter users by role"
                    value={userRoleFilter}
                    onChange={(e) => { setUserRoleFilter(e.target.value); setUserPage(1); }}
                    style={{ width: 140 }}
                  >
                    <option value="ALL">All Roles</option>
                    <option value="ROLE_PATIENT">Patient</option>
                    <option value="ROLE_DOCTOR">Doctor</option>
                    <option value="ROLE_HOSPITAL">Hospital</option>
                    <option value="ROLE_TRIAGE_NURSE">Nurse</option>
                    <option value="ROLE_ADMIN">Admin</option>
                  </select>
                  <select
                    aria-label="Filter users by status"
                    value={userStatusFilter}
                    onChange={(e) => { setUserStatusFilter(e.target.value); setUserPage(1); }}
                    style={{ width: 130 }}
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="ACTIVE">Active</option>
                    <option value="BLOCKED">Blocked</option>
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
                <>
                  <div style={{ overflowX: 'auto' }}>
                    <table className="health-table">
                      <thead>
                        <tr>
                          <th>Name &amp; Facility</th>
                          <th>Email &amp; Phone</th>
                          <th>Role</th>
                          <th>Status</th>
                          <th>Registered / Last Login</th>
                          <th>Admin Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedDbUsers.map((u) => {
                          const isSelf = currentAdmin?.id && currentAdmin.id === u.id;
                          return (
                            <tr key={u.id}>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                  <AvatarBox src={u.avatarUrl} name={u.fullName || u.email} size={34} radius="7px" fontSize={12} />
                                  <div>
                                    <div style={{ fontWeight: 700 }}>{u.fullName}</div>
                                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                                      {u.hospital || u.departmentName || '—'}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td>
                                <div><code style={{ fontSize: 12 }}>{u.email}</code></div>
                                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{u.phone || '—'}</div>
                              </td>
                              <td>
                                <select
                                  aria-label={`Change role for ${u.email}`}
                                  value={u.role}
                                  disabled={isSelf || busyKey === `user-role-${u.id}`}
                                  onChange={(e) => handleAdminRoleChange(u.id, e.target.value)}
                                  style={{ width: 'auto', minWidth: 138, padding: '4px 8px', fontSize: 12 }}
                                >
                                  <option value="ROLE_PATIENT">ROLE_PATIENT</option>
                                  <option value="ROLE_DOCTOR">ROLE_DOCTOR</option>
                                  <option value="ROLE_HOSPITAL">ROLE_HOSPITAL</option>
                                  <option value="ROLE_TRIAGE_NURSE">ROLE_TRIAGE_NURSE</option>
                                  <option value="ROLE_ADMIN">ROLE_ADMIN</option>
                                </select>
                              </td>
                              <td>
                                <StatusBadge
                                  status={u.blocked ? 'CANCELLED' : 'CONFIRMED'}
                                  label={u.blocked ? 'Blocked' : 'Active'}
                                />
                              </td>
                              <td style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                                <div>Reg: {formatShortDate(u.createdAt)}</div>
                                <div>Last: {formatShortDate(u.lastLoginAt)}</div>
                              </td>
                              <td>
                                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditUserError(null);
                                      setEditingUser({ ...u, newPassword: '' });
                                    }}
                                    className="btn btn-secondary btn-sm"
                                    title="Edit profile or reset password"
                                  >
                                    <Pencil size={13} />
                                    <span>Edit / Reset PW</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isSelf || busyKey === `user-block-${u.id}`}
                                    onClick={() => handleToggleUserBlocked(u)}
                                    className="btn btn-secondary btn-sm"
                                    style={{ color: isSelf ? 'var(--text-dim)' : u.blocked ? 'var(--success)' : 'var(--warning)' }}
                                    title={isSelf ? 'Active admin session cannot block itself' : (u.blocked ? 'Unblock user account' : 'Block user account')}
                                  >
                                    {u.blocked ? <Unlock size={13} /> : <Ban size={13} />}
                                    <span>{u.blocked ? 'Unblock' : 'Block'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isSelf}
                                    onClick={() => setConfirmDelete({ type: 'user', id: u.id, label: `${u.fullName} (${u.email})` })}
                                    className="btn btn-secondary btn-sm"
                                    style={{ color: isSelf ? 'var(--text-dim)' : 'var(--danger)' }}
                                    title={isSelf ? 'Active admin session cannot delete itself' : 'Remove user account'}
                                  >
                                    <Trash2 size={13} />
                                    <span>{isSelf ? 'Current' : 'Remove'}</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {totalUserPages > 1 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                        Page <strong className="mono-code">{safeUserPage}</strong> of <strong className="mono-code">{totalUserPages}</strong> ({filteredDbUsers.length} matching accounts)
                      </span>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          disabled={safeUserPage <= 1}
                          onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                          className="btn btn-secondary btn-sm"
                        >
                          Previous
                        </button>
                        <button
                          type="button"
                          disabled={safeUserPage >= totalUserPages}
                          onClick={() => setUserPage((p) => Math.min(totalUserPages, p + 1))}
                          className="btn btn-secondary btn-sm"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {activeTab === 'departments' && (
            <div className="surface-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <h2 style={{ fontSize: 17, fontWeight: 800, margin: 0 }}>Clinical Departments &amp; ICU Units</h2>
                  <p style={{ fontSize: 12.5, color: 'var(--text-muted)', margin: '2px 0 0' }}>
                    Hospital units, bed capacities, and lead specialists.
                  </p>
                </div>
                <span className="mono-code" style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  {departments.length} departments
                </span>
              </div>

              {departments.length === 0 ? (
                <EmptyState icon={Building2} title="No departments configured" />
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table className="health-table">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Department</th>
                        <th>Specialty</th>
                        <th>Lead Physician</th>
                        <th>Occupancy</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {departments.map((dept) => (
                        <tr key={dept.id}>
                          <td className="mono-code" style={{ fontWeight: 700 }}>{dept.code}</td>
                          <td style={{ fontWeight: 700 }}>{dept.name}</td>
                          <td><span className="badge badge-blue">{dept.specialty}</span></td>
                          <td style={{ fontSize: 12.5 }}>{dept.headPhysician || 'Unassigned'}</td>
                          <td className="mono-code" style={{ fontSize: 12.5 }}>
                            {dept.currentOccupancy} / {dept.bedCapacity} beds
                          </td>
                          <td>
                            <button
                              type="button"
                              onClick={() => setConfirmDelete({ type: 'department', id: dept.id, label: dept.name })}
                              className="btn btn-secondary btn-sm"
                              style={{ color: 'var(--danger)' }}
                            >
                              <Trash2 size={13} />
                              <span>Remove</span>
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

          {activeTab === 'ai-settings' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: 20 }}>
              <div className="surface-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <h2 style={{ fontSize: 16.5, fontWeight: 800, margin: 0 }}>Gemini AI Service Status</h2>
                  <p style={{ fontSize: 12.5, color: 'var(--text-muted)', margin: '2px 0 0' }}>
                    Credentials are kept server-side; only masked status is displayed.
                  </p>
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
                <div>
                  <h2 style={{ fontSize: 16.5, fontWeight: 800, margin: 0 }}>API &amp; Diagnostics</h2>
                  <p style={{ fontSize: 12.5, color: 'var(--text-muted)', margin: '2px 0 0' }}>
                    Backend endpoints and OpenAPI documentation.
                  </p>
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
        open={Boolean(confirmDelete)}
        onClose={() => !busyKey && setConfirmDelete(null)}
        title="Confirm Administrative Removal"
        subtitle="Irreversible Action"
        maxWidth={440}
      >
        {confirmDelete && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
              Are you sure you want to permanently remove {confirmDelete.type} <strong>{confirmDelete.label}</strong>?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" onClick={() => setConfirmDelete(null)} className="btn btn-secondary btn-sm">
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(busyKey)}
                onClick={handleConfirmDelete}
                className="btn btn-danger btn-sm"
              >
                <Trash2 size={13} />
                <span>{busyKey ? 'Removing...' : 'Confirm Remove'}</span>
              </button>
            </div>
          </div>
        )}
      </Modal>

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
              if (newUserForm.role === 'ROLE_DOCTOR' || newUserForm.role === 'ROLE_HOSPITAL') {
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
                country: 'India',
                state: 'Bihar',
                city: 'Muzaffarpur',
                specialty: 'General Medicine',
                medicalLicense: '',
                consultationFee: 600,
                avatarUrl: '',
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

          <PhotoUploadField
            value={newUserForm.avatarUrl || ''}
            onChange={(url) => setNewUserForm((p) => ({ ...p, avatarUrl: url }))}
            name={newUserForm.fullName || newUserForm.email}
            label="Profile Photo (optional)"
          />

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
            <>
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
              <LocationCascadeSelect
                country={newUserForm.country}
                state={newUserForm.state}
                city={newUserForm.city}
                onChange={({ country, state, city }) => setNewUserForm((p) => ({ ...p, country, state, city }))}
              />
            </>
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

      <Modal
        open={Boolean(editingUser)}
        onClose={() => !savingUserEdit && setEditingUser(null)}
        title={`Edit User & Credentials: ${editingUser?.fullName || ''}`}
        subtitle={editingUser?.email || ''}
      >
        {editingUser && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSavingUserEdit(true);
              setEditUserError(null);
              try {
                const payload = {
                  fullName: editingUser.fullName,
                  email: editingUser.email,
                  phone: editingUser.phone,
                  role: editingUser.role,
                  hospital: editingUser.hospital,
                  departmentName: editingUser.departmentName,
                  medicalLicense: editingUser.medicalLicense,
                  avatarUrl: editingUser.avatarUrl ?? '',
                  ...(editingUser.newPassword?.trim() ? { newPassword: editingUser.newPassword.trim() } : {}),
                };
                const res = await API.patch(`/api/auth/admin/users/${editingUser.id}`, payload);
                setDbUsers((prev) => prev.map((u) => (u.id === editingUser.id ? res.data : u)));
                if (editingUser.role === 'ROLE_DOCTOR' || editingUser.role === 'ROLE_HOSPITAL') {
                  invalidateDoctorBootstrapCache();
                }
                setEditingUser(null);
              } catch (err) {
                setEditUserError(err.response?.data?.message || 'Unable to update user.');
              } finally {
                setSavingUserEdit(false);
              }
            }}
            style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
          >
            {editUserError && <ErrorBanner message={editUserError} />}

            <PhotoUploadField
              value={editingUser.avatarUrl || ''}
              onChange={(url) => setEditingUser((p) => ({ ...p, avatarUrl: url }))}
              name={editingUser.fullName || editingUser.email}
              label="Account Profile Photo (optional)"
            />

            <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
              <div>
                <label htmlFor="eu-name" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>Full Name *</label>
                <input
                  id="eu-name"
                  type="text"
                  required
                  value={editingUser.fullName || ''}
                  onChange={(e) => setEditingUser((p) => ({ ...p, fullName: e.target.value }))}
                />
              </div>
              <div>
                <label htmlFor="eu-email" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>Login Email *</label>
                <input
                  id="eu-email"
                  type="email"
                  required
                  value={editingUser.email || ''}
                  onChange={(e) => setEditingUser((p) => ({ ...p, email: e.target.value }))}
                />
              </div>
            </div>

            <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
              <div>
                <label htmlFor="eu-phone" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>Phone</label>
                <input
                  id="eu-phone"
                  type="tel"
                  value={editingUser.phone || ''}
                  onChange={(e) => setEditingUser((p) => ({ ...p, phone: e.target.value }))}
                />
              </div>
              <div>
                <label htmlFor="eu-role" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>Role</label>
                <select
                  id="eu-role"
                  value={editingUser.role}
                  disabled={currentAdmin?.id === editingUser.id}
                  onChange={(e) => setEditingUser((p) => ({ ...p, role: e.target.value }))}
                >
                  <option value="ROLE_PATIENT">ROLE_PATIENT</option>
                  <option value="ROLE_DOCTOR">ROLE_DOCTOR</option>
                  <option value="ROLE_HOSPITAL">ROLE_HOSPITAL</option>
                  <option value="ROLE_TRIAGE_NURSE">ROLE_TRIAGE_NURSE</option>
                  <option value="ROLE_ADMIN">ROLE_ADMIN</option>
                </select>
              </div>
            </div>

            <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
              <div>
                <label htmlFor="eu-hosp" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>Hospital / Facility</label>
                <input
                  id="eu-hosp"
                  type="text"
                  value={editingUser.hospital || ''}
                  onChange={(e) => setEditingUser((p) => ({ ...p, hospital: e.target.value }))}
                />
              </div>
              <div>
                <label htmlFor="eu-lic" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>License / ID</label>
                <input
                  id="eu-lic"
                  type="text"
                  value={editingUser.medicalLicense || ''}
                  onChange={(e) => setEditingUser((p) => ({ ...p, medicalLicense: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <label htmlFor="eu-pw" style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4, color: 'var(--accent-blue)' }}>
                Set / Reset Password (optional, min 6 chars)
              </label>
              <input
                id="eu-pw"
                type="password"
                minLength={6}
                placeholder="Leave blank to keep existing BCrypt password"
                value={editingUser.newPassword || ''}
                onChange={(e) => setEditingUser((p) => ({ ...p, newPassword: e.target.value }))}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
              <button type="button" onClick={() => setEditingUser(null)} className="btn btn-secondary btn-sm">Cancel</button>
              <button type="submit" disabled={savingUserEdit} className="btn btn-primary btn-sm">
                <Save size={13} />
                <span>{savingUserEdit ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(editingDoctor)}
        onClose={() => !savingDoctorEdit && setEditingDoctor(null)}
        title={`Edit Specialist: ${editingDoctor?.name || ''}`}
        subtitle="Directory Management"
        maxWidth={600}
      >
        {editingDoctor && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSavingDoctorEdit(true);
              setEditDoctorError(null);
              try {
                const res = await API.patch(`/api/doctors/${editingDoctor.id}`, editingDoctor);
                setDoctors((prev) => prev.map((d) => (d.id === editingDoctor.id ? res.data : d)));
                invalidateDoctorBootstrapCache();
                setEditingDoctor(null);
              } catch (err) {
                setEditDoctorError(err.response?.data?.message || 'Unable to update doctor.');
              } finally {
                setSavingDoctorEdit(false);
              }
            }}
            style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
          >
            {editDoctorError && <ErrorBanner message={editDoctorError} />}
            <PhotoUploadField
              value={editingDoctor.imageUrl || ''}
              onChange={(url) => setEditingDoctor((p) => ({ ...p, imageUrl: url }))}
              name={editingDoctor.name}
              label="Doctor Profile Photo (optional)"
            />
            <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
              <div>
                <label htmlFor="aed-name" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>Name *</label>
                <input
                  id="aed-name"
                  type="text"
                  required
                  value={editingDoctor.name || ''}
                  onChange={(e) => setEditingDoctor((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div>
                <label htmlFor="aed-spec" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>Specialty *</label>
                <input
                  id="aed-spec"
                  type="text"
                  required
                  value={editingDoctor.specialty || ''}
                  onChange={(e) => setEditingDoctor((p) => ({ ...p, specialty: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
              <div>
                <label htmlFor="aed-hosp" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>Hospital / Clinic *</label>
                <input
                  id="aed-hosp"
                  type="text"
                  required
                  value={editingDoctor.hospital || ''}
                  onChange={(e) => setEditingDoctor((p) => ({ ...p, hospital: e.target.value }))}
                />
              </div>
              <div>
                <label htmlFor="aed-fee" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>OPD Fee (INR)</label>
                <input
                  id="aed-fee"
                  type="number"
                  min={0}
                  value={editingDoctor.consultationFee ?? 600}
                  onChange={(e) => setEditingDoctor((p) => ({ ...p, consultationFee: Number(e.target.value) }))}
                />
              </div>
            </div>
            <LocationCascadeSelect
              country={editingDoctor.country || 'India'}
              state={editingDoctor.state || ''}
              city={editingDoctor.city || ''}
              onChange={({ country, state, city }) => setEditingDoctor((p) => ({ ...p, country, state, city }))}
            />
            <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
              <div>
                <label htmlFor="aed-days" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>OPD Days</label>
                <input
                  id="aed-days"
                  type="text"
                  value={editingDoctor.availableDays || ''}
                  onChange={(e) => setEditingDoctor((p) => ({ ...p, availableDays: e.target.value }))}
                />
              </div>
              <div>
                <label htmlFor="aed-slots" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>OPD Hours</label>
                <input
                  id="aed-slots"
                  type="text"
                  value={editingDoctor.availableTimeSlots || ''}
                  onChange={(e) => setEditingDoctor((p) => ({ ...p, availableTimeSlots: e.target.value }))}
                />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
              <button type="button" onClick={() => setEditingDoctor(null)} className="btn btn-secondary btn-sm">Cancel</button>
              <button type="submit" disabled={savingDoctorEdit} className="btn btn-primary btn-sm">
                {savingDoctorEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ProfileSettingsModal
        open={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        onSaved={() => fetchAdminData()}
      />
    </div>
  );
};
