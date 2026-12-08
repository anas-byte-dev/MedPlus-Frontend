import React from 'react';
import { HeartPulse, MapPin, Phone, Mail, ExternalLink, ArrowUpRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Footer = ({ setActiveTab }) => {
  const { user, isPatient, isDoctor, isHospital, isAdmin } = useAuth();
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'https://medplus-backend-brkh.onrender.com';

  const handleNavClick = (tabKey) => {
    if (!setActiveTab) return;
    setActiveTab(tabKey);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer
      style={{
        backgroundColor: 'var(--card-bg)',
        borderTop: '1px solid var(--border)',
        marginTop: 'auto',
        width: '100%',
        color: 'var(--text-secondary)',
      }}
    >
      <section style={{ padding: '36px 20px 28px' }}>
        <div
          style={{
            maxWidth: 1240,
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 28,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  backgroundColor: 'var(--primary)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <HeartPulse size={17} />
              </div>
              <span style={{ fontSize: 17, fontWeight: 800, color: 'var(--text-main)' }}>MedPlus</span>
            </div>
            <p style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--text-muted)', margin: 0 }}>
              Outpatient consultation scheduling and specialist directory across Muzaffarpur, Patna, and Delhi NCR.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Medical Hubs
            </span>
            <div style={{ fontSize: 13, display: 'flex', alignItems: 'flex-start', gap: 6 }}>
              <MapPin size={14} color="var(--accent-blue)" style={{ marginTop: 3, flexShrink: 0 }} />
              <span>Muzaffarpur • Prasad Hospital & Specialist Clinics</span>
            </div>
            <div style={{ fontSize: 13, display: 'flex', alignItems: 'flex-start', gap: 6 }}>
              <MapPin size={14} color="var(--success)" style={{ marginTop: 3, flexShrink: 0 }} />
              <span>Patna • AIIMS Patna, IGIMS, Medanta</span>
            </div>
            <div style={{ fontSize: 13, display: 'flex', alignItems: 'flex-start', gap: 6 }}>
              <MapPin size={14} color="var(--primary)" style={{ marginTop: 3, flexShrink: 0 }} />
              <span>Delhi NCR • AIIMS New Delhi, Safdarjung Hospital</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Navigation
            </span>
            <button
              type="button"
              onClick={() => handleNavClick('directory')}
              style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: 'var(--text-secondary)', fontSize: 13, cursor: 'pointer' }}
            >
              Specialist Directory
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('ai-assistant')}
              style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: 'var(--text-secondary)', fontSize: 13, cursor: 'pointer' }}
            >
              Health Guidance Assistant
            </button>
            {user && isPatient && (
              <button
                type="button"
                onClick={() => handleNavClick('patient')}
                style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: 'var(--text-secondary)', fontSize: 13, cursor: 'pointer' }}
              >
                Patient Portal
              </button>
            )}
            {user && isDoctor && (
              <button
                type="button"
                onClick={() => handleNavClick('doctor')}
                style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: 'var(--text-secondary)', fontSize: 13, cursor: 'pointer' }}
              >
                Physician OPD Queue
              </button>
            )}
            {user && isHospital && (
              <button
                type="button"
                onClick={() => handleNavClick('hospital')}
                style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: 'var(--text-secondary)', fontSize: 13, cursor: 'pointer' }}
              >
                Hospital Operations
              </button>
            )}
            {user && isAdmin && (
              <button
                type="button"
                onClick={() => handleNavClick('admin')}
                style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: 'var(--text-secondary)', fontSize: 13, cursor: 'pointer' }}
              >
                Admin Console
              </button>
            )}
            {!user && (
              <button
                type="button"
                onClick={() => handleNavClick('login')}
                style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: 'var(--text-secondary)', fontSize: 13, cursor: 'pointer' }}
              >
                Sign In / Patient Registration
              </button>
            )}
            <a
              href={`${apiBaseUrl}/swagger-ui.html`}
              target="_blank"
              rel="noreferrer"
              style={{ color: 'var(--text-secondary)', fontSize: 13, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <span>API Docs</span>
              <ExternalLink size={12} />
            </a>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Support & Emergency
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13 }}>
              <Phone size={14} color="var(--danger)" />
              <span>Emergency Helpline: <strong>108 / 112</strong></span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13 }}>
              <Mail size={14} color="var(--accent-blue)" />
              <span>anassidd7256@gmail.com</span>
            </div>
          </div>
        </div>
      </section>

      <section style={{ borderTop: '1px solid var(--border)', padding: '14px 20px', backgroundColor: 'var(--bg-muted)' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, fontSize: 12.5 }}>
          <span>© 2026 MedPlus Healthcare • Built by Anas Siddiqui</span>
          <div style={{ display: 'flex', gap: 16 }}>
            <a href="https://github.com/anas-byte-dev/" target="_blank" rel="noreferrer" style={{ color: 'var(--text-muted)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              GitHub <ArrowUpRight size={12} />
            </a>
            <a href="https://www.linkedin.com/in/anas-siddiqui-b46a23209/" target="_blank" rel="noreferrer" style={{ color: 'var(--text-muted)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              LinkedIn <ArrowUpRight size={12} />
            </a>
          </div>
        </div>
      </section>
    </footer>
  );
};
