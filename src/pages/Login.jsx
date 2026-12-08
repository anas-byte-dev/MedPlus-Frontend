import React, { useState, useEffect } from 'react';
import {
  LogIn,
  UserPlus,
  Mail,
  Lock,
  CheckCircle2,
  AlertCircle,
  RefreshCcw,
  MailCheck,
  ChevronDown,
  ChevronUp,
  User,
  Stethoscope,
  Building2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchDoctorBootstrap } from '../api';

export const Login = ({ onSuccess }) => {
  const { login, register, resendVerification, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('login');
  const [verificationPending, setVerificationPending] = useState(false);
  const [pendingEmail, setPendingEmail] = useState('');
  const [resendMsg, setResendMsg] = useState('');
  const [showDemoAccounts, setShowDemoAccounts] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Registration state supporting Patient, Doctor (individual/hospital), and Hospital
  const [regRole, setRegRole] = useState('ROLE_PATIENT');
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regCity, setRegCity] = useState('Muzaffarpur');
  const [regAddress, setRegAddress] = useState('');
  const [regLicense, setRegLicense] = useState('');

  // Doctor & Hospital fields
  const [practiceMode, setPracticeMode] = useState('hospital'); // 'hospital' | 'individual'
  const [regHospital, setRegHospital] = useState('');
  const [customHospital, setCustomHospital] = useState('');
  const [regSpecialty, setRegSpecialty] = useState('General Medicine');
  const [regQualifications, setRegQualifications] = useState('MBBS, MD');
  const [regDesignation, setRegDesignation] = useState('Consultant Specialist');
  const [regExperience, setRegExperience] = useState('6');
  const [regFee, setRegFee] = useState('600');
  const [regDays, setRegDays] = useState('Mon - Sat');
  const [regSlots, setRegSlots] = useState('10:00 AM - 02:00 PM');

  const [availableHospitals, setAvailableHospitals] = useState([]);
  const [availableCities, setAvailableCities] = useState(['Muzaffarpur', 'Patna', 'Delhi']);

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (activeTab === 'register' && availableHospitals.length === 0) {
      fetchDoctorBootstrap()
        .then((data) => {
          if (data?.hospitals?.length) {
            setAvailableHospitals(data.hospitals);
            setRegHospital((prev) => prev || data.hospitals[0]);
          }
          if (data?.cities?.length) {
            setAvailableCities(data.cities);
          }
        })
        .catch(() => {});
    }
  }, [activeTab, availableHospitals.length]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    const res = await login(email.trim(), password);
    if (res.success) {
      onSuccess?.();
    } else if (res.needsEmailVerification) {
      setPendingEmail(email.trim());
      setVerificationPending(true);
    } else {
      setError(res.error || 'Invalid email or password.');
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!regFullName.trim() || !regEmail.trim() || !regPassword) {
      setError('Please complete your full name, email address, and password.');
      return;
    }
    if (regPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (regPhone.trim() && regPhone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit mobile number or leave phone blank.');
      return;
    }

    let resolvedHospital = null;
    if (regRole === 'ROLE_HOSPITAL') {
      resolvedHospital = customHospital.trim() || regHospital.trim();
      if (!resolvedHospital) {
        setError('Please enter your hospital or clinic facility name.');
        return;
      }
    } else if (regRole === 'ROLE_DOCTOR') {
      if (practiceMode === 'hospital') {
        resolvedHospital = regHospital === '__CUSTOM__' ? customHospital.trim() : regHospital.trim();
        if (!resolvedHospital) {
          setError('Please choose a connected hospital or enter your clinic name.');
          return;
        }
      } else {
        resolvedHospital = customHospital.trim() || `Independent Clinic (${regCity || 'OPD'})`;
      }
    }

    const res = await register({
      fullName: regFullName.trim(),
      email: regEmail.trim(),
      password: regPassword,
      phone: regPhone.trim(),
      role: regRole,
      hospital: resolvedHospital,
      city: regCity.trim(),
      address: regAddress.trim(),
      medicalLicense: regLicense.trim(),
      specialty: regRole === 'ROLE_DOCTOR' ? regSpecialty.trim() : null,
      qualifications: regRole === 'ROLE_DOCTOR' ? regQualifications.trim() : null,
      designation: regRole === 'ROLE_DOCTOR' ? regDesignation.trim() : null,
      experienceYears: regRole === 'ROLE_DOCTOR' ? regExperience : null,
      consultationFee: regRole === 'ROLE_DOCTOR' ? regFee : null,
      availableDays: regRole === 'ROLE_DOCTOR' ? regDays.trim() : null,
      availableTimeSlots: regRole === 'ROLE_DOCTOR' ? regSlots.trim() : null,
    });

    if (res.success) {
      if (res.needsEmailVerification) {
        setPendingEmail(regEmail.trim());
        setEmail(regEmail.trim());
        setPassword('');
        setActiveTab('login');
        setVerificationPending(true);
      } else {
        // Immediately sign in newly registered Patient, Doctor, or Hospital
        const loginRes = await login(regEmail.trim(), regPassword);
        if (loginRes.success) {
          onSuccess?.();
        } else {
          setEmail(regEmail.trim());
          setPassword('');
          setActiveTab('login');
          setSuccessMsg(res.message || 'Account created. Please sign in.');
        }
      }
    } else {
      setError(res.error || 'Registration failed. This email may already be in use.');
    }
  };

  const handleResendVerification = async () => {
    setResendMsg('');
    const res = await resendVerification(pendingEmail);
    setResendMsg(res.success ? res.message : res.error);
  };

  const handleDemoLogin = async (demoEmail, label) => {
    setError('');
    setSuccessMsg('');
    setEmail(demoEmail);
    setPassword('password123');
    const res = await login(demoEmail, 'password123');
    if (res.success) {
      onSuccess?.();
    } else {
      setError(`Could not sign in as ${label}: ${res.error}`);
    }
  };

  return (
    <div style={{ maxWidth: 540, margin: '20px auto 48px', width: '100%', display: 'flex', flexDirection: 'column', gap: 18 }}>
      {verificationPending ? (
        <div className="surface-card" style={{ padding: 32, textAlign: 'center' }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              backgroundColor: 'var(--success-light)',
              color: 'var(--success)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
            }}
          >
            <MailCheck size={28} />
          </div>
          <h1 style={{ fontSize: 21, marginBottom: 8 }}>Verify Your Email</h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 6 }}>
            We sent a confirmation link to:
          </p>
          <p style={{ fontWeight: 700, color: 'var(--accent-blue)', marginBottom: 16 }}>{pendingEmail}</p>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20 }}>
            Click the verification link in your inbox, then return here to sign in.
          </p>

          {resendMsg && (
            <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: 'var(--success-light)', color: 'var(--success)', fontSize: 13, marginBottom: 14 }}>
              {resendMsg}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setVerificationPending(false);
                setActiveTab('login');
              }}
            >
              <LogIn size={16} />
              <span>Return to Sign In</span>
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleResendVerification} disabled={loading}>
              <RefreshCcw size={14} />
              <span>Resend Verification Email</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          <div style={{ textAlign: 'left', borderBottom: '1px solid var(--border)', paddingBottom: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--accent-blue)', marginBottom: 4 }}>
              MedPlus Clinical Portal
            </div>
            <h1 className="display-heading" style={{ fontSize: 26, margin: 0 }}>Sign in or create an account</h1>
            <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 4, marginBottom: 0 }}>
              Patients, individual or hospital-connected Doctors, Hospital Operations, and System Administrators.
            </p>
          </div>

          <div className="surface-card" style={{ padding: 24 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                backgroundColor: 'var(--bg-muted)',
                padding: 4,
                borderRadius: 10,
                marginBottom: 18,
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setActiveTab('login');
                  setError('');
                  setSuccessMsg('');
                }}
                style={{
                  padding: '8px 14px',
                  borderRadius: 8,
                  border: 'none',
                  fontWeight: 700,
                  fontSize: 13.5,
                  cursor: 'pointer',
                  backgroundColor: activeTab === 'login' ? 'var(--bg-surface)' : 'transparent',
                  color: activeTab === 'login' ? 'var(--text-main)' : 'var(--text-muted)',
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('register');
                  setError('');
                  setSuccessMsg('');
                }}
                style={{
                  padding: '8px 14px',
                  borderRadius: 8,
                  border: 'none',
                  fontWeight: 700,
                  fontSize: 13.5,
                  cursor: 'pointer',
                  backgroundColor: activeTab === 'register' ? 'var(--bg-surface)' : 'transparent',
                  color: activeTab === 'register' ? 'var(--text-main)' : 'var(--text-muted)',
                }}
              >
                Register Account
              </button>
            </div>

            {error && (
              <div
                role="alert"
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                  padding: '10px 12px',
                  borderRadius: 8,
                  backgroundColor: 'var(--danger-light)',
                  border: '1px solid var(--danger)',
                  color: 'var(--danger)',
                  fontSize: 13,
                  marginBottom: 14,
                }}
              >
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '10px 12px',
                  borderRadius: 8,
                  backgroundColor: 'var(--success-light)',
                  border: '1px solid var(--success)',
                  color: 'var(--success)',
                  fontSize: 13,
                  marginBottom: 14,
                }}
              >
                <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
                <span>{successMsg}</span>
              </div>
            )}

            {activeTab === 'login' ? (
              <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label htmlFor="login-email" style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                    Email Address
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Mail size={15} color="var(--text-dim)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      id="login-email"
                      type="email"
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      style={{ paddingLeft: 36 }}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="login-password" style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                    Password
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Lock size={15} color="var(--text-dim)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      id="login-password"
                      type="password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      style={{ paddingLeft: 36 }}
                      required
                    />
                  </div>
                </div>

                <button type="submit" disabled={loading} className="btn btn-primary" style={{ marginTop: 4 }}>
                  <LogIn size={16} />
                  <span>{loading ? 'Signing in (connecting to server)...' : 'Sign In'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 6 }}>
                    Select Account Type
                  </span>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                    {[
                      { id: 'ROLE_PATIENT', label: 'Patient', icon: User },
                      { id: 'ROLE_DOCTOR', label: 'Doctor', icon: Stethoscope },
                      { id: 'ROLE_HOSPITAL', label: 'Hospital', icon: Building2 },
                    ].map((opt) => {
                      const Icon = opt.icon;
                      const active = regRole === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setRegRole(opt.id)}
                          className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                        >
                          <Icon size={14} />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
                  <div>
                    <label htmlFor="reg-name" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                      {regRole === 'ROLE_HOSPITAL' ? 'Coordinator Name *' : regRole === 'ROLE_DOCTOR' ? 'Doctor Name *' : 'Full Name *'}
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      placeholder={regRole === 'ROLE_DOCTOR' ? 'Dr. Priya Nair' : 'Full name'}
                      value={regFullName}
                      onChange={(e) => setRegFullName(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-phone" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                      Mobile Number
                    </label>
                    <input
                      id="reg-phone"
                      type="tel"
                      placeholder="+91 72569 96846"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                    />
                  </div>
                </div>

                <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
                  <div>
                    <label htmlFor="reg-email" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                      Email Address *
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      placeholder="name@example.com"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-password" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                      Password *
                    </label>
                    <input
                      id="reg-password"
                      type="password"
                      placeholder="Min 6 characters"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {regRole === 'ROLE_DOCTOR' && (
                  <div style={{ padding: 14, borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-band)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--accent-blue)' }}>
                      Physician Practice &amp; Directory Profile
                    </div>

                    <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
                      <button
                        type="button"
                        onClick={() => setPracticeMode('hospital')}
                        className={`btn btn-sm ${practiceMode === 'hospital' ? 'btn-primary' : 'btn-secondary'}`}
                      >
                        Connected to Hospital
                      </button>
                      <button
                        type="button"
                        onClick={() => setPracticeMode('individual')}
                        className={`btn btn-sm ${practiceMode === 'individual' ? 'btn-primary' : 'btn-secondary'}`}
                      >
                        Individual / Independent Clinic
                      </button>
                    </div>

                    {practiceMode === 'hospital' ? (
                      <div>
                        <label htmlFor="reg-hosp-select" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                          Select Connected Hospital *
                        </label>
                        <select
                          id="reg-hosp-select"
                          value={regHospital}
                          onChange={(e) => setRegHospital(e.target.value)}
                        >
                          {availableHospitals.map((h) => (
                            <option key={h} value={h}>{h}</option>
                          ))}
                          <option value="__CUSTOM__">Other Hospital / Enter Name...</option>
                        </select>
                        {regHospital === '__CUSTOM__' && (
                          <input
                            type="text"
                            placeholder="Enter hospital name"
                            value={customHospital}
                            onChange={(e) => setCustomHospital(e.target.value)}
                            style={{ marginTop: 8 }}
                            required
                          />
                        )}
                      </div>
                    ) : (
                      <div>
                        <label htmlFor="reg-ind-clinic" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                          Individual Clinic Name
                        </label>
                        <input
                          id="reg-ind-clinic"
                          type="text"
                          placeholder="e.g. Nair Heart & Medical Clinic"
                          value={customHospital}
                          onChange={(e) => setCustomHospital(e.target.value)}
                        />
                      </div>
                    )}

                    <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
                      <div>
                        <label htmlFor="reg-spec" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                          Specialty *
                        </label>
                        <input
                          id="reg-spec"
                          type="text"
                          value={regSpecialty}
                          onChange={(e) => setRegSpecialty(e.target.value)}
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor="reg-qual" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                          Qualifications
                        </label>
                        <input
                          id="reg-qual"
                          type="text"
                          value={regQualifications}
                          onChange={(e) => setRegQualifications(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="modal-form-grid-3" style={{ marginBottom: 0 }}>
                      <div>
                        <label htmlFor="reg-doc-city" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                          City *
                        </label>
                        <select id="reg-doc-city" value={regCity} onChange={(e) => setRegCity(e.target.value)}>
                          {availableCities.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="reg-doc-exp" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                          Exp (Years)
                        </label>
                        <input
                          id="reg-doc-exp"
                          type="number"
                          min="0"
                          value={regExperience}
                          onChange={(e) => setRegExperience(e.target.value)}
                        />
                      </div>
                      <div>
                        <label htmlFor="reg-doc-fee" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                          OPD Fee (₹)
                        </label>
                        <input
                          id="reg-doc-fee"
                          type="number"
                          min="0"
                          value={regFee}
                          onChange={(e) => setRegFee(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
                      <div>
                        <label htmlFor="reg-doc-days" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                          OPD Days
                        </label>
                        <input
                          id="reg-doc-days"
                          type="text"
                          value={regDays}
                          onChange={(e) => setRegDays(e.target.value)}
                        />
                      </div>
                      <div>
                        <label htmlFor="reg-doc-slots" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                          OPD Hours
                        </label>
                        <input
                          id="reg-doc-slots"
                          type="text"
                          value={regSlots}
                          onChange={(e) => setRegSlots(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
                      <div>
                        <label htmlFor="reg-doc-lic" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                          Medical License / Reg No.
                        </label>
                        <input
                          id="reg-doc-lic"
                          type="text"
                          placeholder="NMC / State Reg"
                          value={regLicense}
                          onChange={(e) => setRegLicense(e.target.value)}
                        />
                      </div>
                      <div>
                        <label htmlFor="reg-doc-desg" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                          Designation
                        </label>
                        <input
                          id="reg-doc-desg"
                          type="text"
                          value={regDesignation}
                          onChange={(e) => setRegDesignation(e.target.value)}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="reg-doc-addr" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                        Clinic / OPD Address
                      </label>
                      <input
                        id="reg-doc-addr"
                        type="text"
                        placeholder="Street, block, or hospital wing"
                        value={regAddress}
                        onChange={(e) => setRegAddress(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                {regRole === 'ROLE_HOSPITAL' && (
                  <div style={{ padding: 14, borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-band)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--accent-blue)' }}>
                      Hospital / Clinic Registration Details
                    </div>

                    <div>
                      <label htmlFor="reg-hosp-name" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                        Hospital / Facility Name *
                      </label>
                      <input
                        id="reg-hosp-name"
                        type="text"
                        placeholder="e.g. Lifeline Multispeciality Hospital"
                        value={customHospital}
                        onChange={(e) => setCustomHospital(e.target.value)}
                        required
                      />
                    </div>

                    <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
                      <div>
                        <label htmlFor="reg-hosp-city" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                          City *
                        </label>
                        <input
                          id="reg-hosp-city"
                          type="text"
                          value={regCity}
                          onChange={(e) => setRegCity(e.target.value)}
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor="reg-hosp-lic" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                          Facility Registration No.
                        </label>
                        <input
                          id="reg-hosp-lic"
                          type="text"
                          placeholder="HOSP-REG-..."
                          value={regLicense}
                          onChange={(e) => setRegLicense(e.target.value)}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="reg-hosp-addr" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                        Facility Address
                      </label>
                      <input
                        id="reg-hosp-addr"
                        type="text"
                        placeholder="Full street address"
                        value={regAddress}
                        onChange={(e) => setRegAddress(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
                  {regRole === 'ROLE_DOCTOR'
                    ? 'Doctors automatically receive an active OPD directory profile linked to their portal.'
                    : regRole === 'ROLE_HOSPITAL'
                    ? 'Hospitals can onboard connected specialist doctors directly from Hospital Operations.'
                    : 'To add Admin Team accounts, sign in to Admin Console (admin@medplus.com) -> Registered Accounts -> Provision Account.'}
                </p>

                <button type="submit" disabled={loading} className="btn btn-primary">
                  <UserPlus size={16} />
                  <span>{loading ? 'Creating account...' : 'Create Account & Continue'}</span>
                </button>
              </form>
            )}
          </div>

          <div className="surface-card" style={{ padding: '14px 18px' }}>
            <button
              type="button"
              onClick={() => setShowDemoAccounts((v) => !v)}
              style={{
                width: '100%',
                background: 'none',
                border: 'none',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                cursor: 'pointer',
                color: 'var(--text-secondary)',
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              <span>One-Click Demo Logins (Patient · Doctor · Hospital · Admin)</span>
              {showDemoAccounts ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {showDemoAccounts && (
              <div style={{ marginTop: 12 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {[
                    { email: 'patient@medplus.com', label: 'Patient' },
                    { email: 'doctor@medplus.com', label: 'Doctor' },
                    { email: 'hospital@medplus.com', label: 'Hospital' },
                    { email: 'admin@medplus.com', label: 'Admin' },
                  ].map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      disabled={loading}
                      onClick={() => handleDemoLogin(acc.email, acc.label)}
                      className="btn btn-secondary btn-sm"
                      style={{ justifyContent: 'flex-start', flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}
                    >
                      <span style={{ fontWeight: 700 }}>{acc.label} Portal</span>
                      <span className="mono-code" style={{ fontSize: 11, color: 'var(--text-muted)' }}>{acc.email}</span>
                    </button>
                  ))}
                </div>
                <p className="mono-code" style={{ fontSize: 11, color: 'var(--text-dim)', margin: '8px 0 0' }}>
                  Password for all 4 demo accounts: password123
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
