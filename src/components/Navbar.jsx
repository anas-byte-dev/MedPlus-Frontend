import React, { useState } from 'react';
import {
  Stethoscope,
  Building2,
  Shield,
  LogOut,
  LogIn,
  MessageSquareHeart,
  Menu,
  X,
  Calendar,
  Sun,
  Moon,
  Eye,
  BookOpen,
  HelpCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { AvatarBox } from './ui/AvatarBox';
import { ProfileSettingsModal } from './ui/ProfileSettingsModal';

const BrandMark = () => (
  <img
    src="/favicon.svg"
    alt="MedPlus logo"
    width="30"
    height="30"
    style={{
      width: 30,
      height: 30,
      borderRadius: 7,
      objectFit: 'contain',
      display: 'block',
      flexShrink: 0,
    }}
  />
);

export const Navbar = ({ activeTab, setActiveTab }) => {
  const { user, logout, isDoctor, isHospital, isPatient, isAdmin } = useAuth();
  const { theme, setTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  const handleTabClick = (tab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const homeTab = isPatient ? 'patient' : isDoctor ? 'doctor' : isHospital ? 'hospital' : isAdmin ? 'admin' : 'directory';

  const navItems = !user
    ? [
        { id: 'directory', label: 'Find Specialists', icon: Stethoscope },
        { id: 'how-it-works', label: 'How It Works', icon: BookOpen },
        { id: 'faq', label: 'FAQ', icon: HelpCircle },
        { id: 'ai-assistant', label: 'Health Guidance', icon: MessageSquareHeart },
      ]
    : isPatient
    ? [
        { id: 'directory', label: 'Find Specialists', icon: Stethoscope },
        { id: 'patient', label: 'My Appointments', icon: Calendar },
        { id: 'how-it-works', label: 'How It Works', icon: BookOpen },
        { id: 'faq', label: 'FAQ', icon: HelpCircle },
        { id: 'ai-assistant', label: 'Health Guidance', icon: MessageSquareHeart },
      ]
    : isDoctor
    ? [
        { id: 'doctor', label: 'OPD Schedule', icon: Stethoscope },
        { id: 'directory', label: 'Directory', icon: Calendar },
        { id: 'how-it-works', label: 'How It Works', icon: BookOpen },
        { id: 'faq', label: 'FAQ', icon: HelpCircle },
      ]
    : isHospital
    ? [
        { id: 'hospital', label: 'Hospital Operations', icon: Building2 },
        { id: 'directory', label: 'Directory', icon: Stethoscope },
        { id: 'how-it-works', label: 'How It Works', icon: BookOpen },
        { id: 'faq', label: 'FAQ', icon: HelpCircle },
      ]
    : isAdmin
    ? [
        { id: 'admin', label: 'Admin Console', icon: Shield },
        { id: 'directory', label: 'Directory', icon: Stethoscope },
        { id: 'how-it-works', label: 'How It Works', icon: BookOpen },
        { id: 'faq', label: 'FAQ', icon: HelpCircle },
      ]
    : [{ id: 'directory', label: 'Find Specialists', icon: Stethoscope }];

  return (
    <header
      style={{
        borderBottom: '1px solid var(--border)',
        backgroundColor: 'var(--card-bg)',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        width: '100%',
      }}
    >
      <div
        style={{
          maxWidth: 1280,
          margin: '0 auto',
          padding: '0 20px',
          height: 62,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
          <button
            type="button"
            onClick={() => handleTabClick(homeTab)}
            style={{
              background: 'none',
              border: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              cursor: 'pointer',
              flexShrink: 0,
              textAlign: 'left',
            }}
          >
            <BrandMark />
            <div>
              <span style={{ fontSize: 17, fontWeight: 800, color: 'var(--text-main)', letterSpacing: -0.3, display: 'block', lineHeight: 1.1 }}>
                MedPlus
              </span>
              <span style={{ fontSize: 10.5, color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.02em' }} className="hide-on-mobile">
                OPD &amp; Specialist Care
              </span>
            </div>
          </button>

          <nav className="desktop-only" aria-label="Primary" style={{ alignItems: 'center', gap: 18 }}>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabClick(item.id)}
                  className={`nav-link ${activeTab === item.id ? 'active' : ''}`}
                >
                  <Icon size={15} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            className="desktop-theme-switcher"
            role="group"
            aria-label="Color theme"
            style={{
              alignItems: 'center',
              backgroundColor: 'var(--bg-muted)',
              padding: 2,
              borderRadius: 8,
              border: '1px solid var(--border)',
            }}
          >
            {[
              { id: 'light', label: 'Light', icon: Sun },
              { id: 'dark', label: 'Dark', icon: Moon },
              { id: 'eye-comfort', label: 'Warm', icon: Eye },
            ].map((t) => {
              const Icon = t.icon;
              const active = theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheme(t.id)}
                  aria-pressed={active}
                  title={`${t.label} display mode`}
                  style={{
                    padding: '4px 8px',
                    borderRadius: 6,
                    border: active ? '1px solid var(--border)' : '1px solid transparent',
                    background: active ? 'var(--card-bg)' : 'transparent',
                    color: active ? 'var(--text-main)' : 'var(--text-muted)',
                    boxShadow: active ? 'var(--shadow-xs)' : 'none',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    fontSize: 11.5,
                    fontWeight: 700,
                  }}
                >
                  <Icon size={13} />
                  <span className="theme-btn-label">{t.label}</span>
                </button>
              );
            })}
          </div>

          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                onClick={() => setShowProfileModal(true)}
                title="Open Profile & Photo Settings"
                style={{
                  background: 'none',
                  border: '1.5px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  padding: '3px 8px 3px 3px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  cursor: 'pointer',
                  backgroundColor: 'var(--bg-band)',
                }}
              >
                <AvatarBox src={user.avatarUrl} name={user.fullName || user.email} size={30} radius="6px" />
                <div style={{ textAlign: 'left', flexDirection: 'column' }} className="desktop-only">
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-main)', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {user.fullName || user.email}
                  </span>
                  <span style={{ fontSize: 10.5, color: 'var(--text-muted)', fontWeight: 600 }}>
                    {isDoctor ? 'Physician' : isHospital ? 'Hospital' : isAdmin ? 'Administrator' : 'Patient'} · Profile
                  </span>
                </div>
              </button>
              <button
                type="button"
                onClick={logout}
                className="btn btn-secondary btn-sm"
                style={{ color: 'var(--danger)' }}
                title="Sign Out"
              >
                <LogOut size={14} />
                <span className="desktop-only">Sign Out</span>
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => handleTabClick('login')} className="btn btn-primary btn-sm">
              <LogIn size={14} />
              <span>Sign In</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="mobile-only btn btn-secondary btn-sm"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            style={{ padding: 6 }}
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div
          style={{
            backgroundColor: 'var(--card-bg)',
            borderTop: '1px solid var(--border)',
            padding: '12px 16px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px', backgroundColor: 'var(--bg-muted)', borderRadius: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>Display Mode</span>
            <div style={{ display: 'flex', gap: 4 }}>
              {[
                { id: 'light', label: 'Light', icon: Sun },
                { id: 'dark', label: 'Dark', icon: Moon },
                { id: 'eye-comfort', label: 'Warm', icon: Eye },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTheme(t.id)}
                    className={`btn btn-sm ${theme === t.id ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ padding: '4px 8px', fontSize: 11.5 }}
                  >
                    <Icon size={12} /> {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabClick(item.id)}
                className={`btn btn-sm ${activeTab === item.id ? 'btn-primary' : 'btn-secondary'}`}
                style={{ justifyContent: 'flex-start' }}
              >
                <Icon size={14} />
                <span>{item.label}</span>
              </button>
            );
          })}

          {!user && (
            <button type="button" onClick={() => handleTabClick('login')} className="btn btn-primary btn-sm" style={{ justifyContent: 'flex-start' }}>
              <LogIn size={14} />
              <span>Sign In / Register</span>
            </button>
          )}
        </div>
      )}

      <ProfileSettingsModal open={showProfileModal} onClose={() => setShowProfileModal(false)} />
    </header>
  );
};
