import React, { useState } from 'react';
import {
  HeartPulse,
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
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Login = ({ onSuccess }) => {
  const { login, register, resendVerification, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('login');
  const [verificationPending, setVerificationPending] = useState(false);
  const [pendingEmail, setPendingEmail] = useState('');
  const [resendMsg, setResendMsg] = useState('');
  const [showDemoAccounts, setShowDemoAccounts] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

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

    const res = await register({
      fullName: regFullName.trim(),
      email: regEmail.trim(),
      password: regPassword,
      phone: regPhone.trim(),
    });

    if (res.success) {
      if (res.needsEmailVerification) {
        setPendingEmail(regEmail.trim());
        setEmail(regEmail.trim());
        setPassword('');
        setActiveTab('login');
        setVerificationPending(true);
      } else {
        setEmail(regEmail.trim());
        setPassword('');
        setActiveTab('login');
        setSuccessMsg(res.message || 'Account created. Please sign in.');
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
    <div style={{ maxWidth: 460, margin: '24px auto 48px', width: '100%', display: 'flex', flexDirection: 'column', gap: 18 }}>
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
          <div style={{ textAlign: 'center' }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                backgroundColor: 'var(--primary)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 10px',
              }}
            >
              <HeartPulse size={24} />
            </div>
            <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>MedPlus Portal</h1>
            <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 4 }}>
              Sign in to manage OPD appointments and clinical schedules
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
                Create Patient Account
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
                  <span>{loading ? 'Signing in...' : 'Sign In'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label htmlFor="reg-name" style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                    Full Name *
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    placeholder="e.g. Rameshwar Sharma"
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="reg-email" style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>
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
                  <label htmlFor="reg-phone" style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                    Mobile Number
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="reg-password" style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                    Password *
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    placeholder="Minimum 6 characters"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    required
                  />
                </div>

                <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
                  New accounts are created as Patient accounts. Clinical staff accounts are provisioned by facility administrators.
                </p>

                <button type="submit" disabled={loading} className="btn btn-primary">
                  <UserPlus size={16} />
                  <span>{loading ? 'Creating account...' : 'Create Account'}</span>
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
              <span>Demo Role Accounts (Preview)</span>
              {showDemoAccounts ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {showDemoAccounts && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 12 }}>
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
                    <span style={{ fontWeight: 700 }}>{acc.label}</span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{acc.email}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
