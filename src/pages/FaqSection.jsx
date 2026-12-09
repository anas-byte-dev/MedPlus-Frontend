import React, { useState } from 'react';
import { ChevronDown, ChevronUp, HelpCircle, ArrowRight, Mail } from 'lucide-react';

const FAQ_ITEMS = [
  {
    id: 'faq-book',
    question: '1. How can I book an appointment on MedPlus?',
    answer:
      'Open the Find Specialists directory (or Hospitals view), filter by location, specialty, or hospital, select a doctor to inspect live 30-minute OPD slots, sign in, enter patient details, and confirm. You immediately receive a MED-APT booking reference and a printable PDF OPD pass.',
  },
  {
    id: 'faq-account',
    question: '2. Do I need to create an account to book an appointment?',
    answer:
      'Yes. Visitors can freely browse hospitals, doctor profiles, live slot availability, and check an existing booking pass via Track Pass without logging in, while reserving a new appointment requires signing in or creating an account to protect slot integrity.',
  },
  {
    id: 'faq-find-doctor',
    question: '3. How can I find the right doctor for my health concern?',
    answer:
      'You can search and filter the directory by medical specialty, qualifications, hospital, location, rating, experience, or consultation fee. If you are unsure which department fits your symptoms, try the Health Guidance section for informational specialty suggestions before booking.',
  },
  {
    id: 'faq-choose-hosp-doc',
    question: '4. Can I choose my preferred hospital and doctor?',
    answer:
      'Yes. You can switch between the Hospitals directory and Doctors directory, view hospital profiles showing affiliated specialists and fee ranges, or filter doctors directly by your preferred hospital or independent clinic.',
  },
  {
    id: 'faq-check-confirmation',
    question: '5. How can I check whether my appointment is confirmed?',
    answer:
      'After booking, your screen displays the confirmation pass and MED-APT reference. Signed-in users can view all their confirmed, completed, or cancelled passes under My Appointments / My Passes, and anyone with the reference code can look up its current status under Track Pass.',
  },
  {
    id: 'faq-cancel-reschedule',
    question: '6. Can I cancel or reschedule my appointment?',
    answer:
      'Confirmed appointments can be cancelled at any time before completion from your signed-in consultations list or via Track Pass using your booking reference and registered phone number. Cancelling immediately frees the slot so you can book a new time (direct in-place rescheduling is handled by cancelling and selecting a new slot).',
  },
  {
    id: 'faq-fees-details',
    question: '7. Are consultation fees and hospital details displayed before booking?',
    answer:
      'Yes. Every doctor card, hospital card, profile modal, and booking form clearly displays the consultation fee (INR), hospital/clinic name, city/state, address (when recorded), OPD days, and consulting hours before you confirm.',
  },
  {
    id: 'faq-booking-fails',
    question: '8. What should I do if my appointment booking fails?',
    answer:
      'Check the displayed message: if the selected slot was reserved just moments earlier, MedPlus refreshes slot availability automatically so you can choose another open time. Also make sure you are signed in, selected a future date matching the doctor’s active OPD days, and completed all required patient fields.',
  },
  {
    id: 'faq-privacy',
    question: '9. How is my personal information protected on MedPlus?',
    answer:
      'Passwords are stored using strong BCrypt hashing (never plaintext), API requests use HTTPS and JWT bearer authentication with server-side role and ownership checks, and public booking-reference lookups mask phone numbers and email addresses for unauthenticated viewers.',
  },
];

export const FaqSection = ({ onExploreDirectory, onOpenGuide }) => {
  const [openIds, setOpenIds] = useState(['faq-book']);

  const toggleItem = (id) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22, width: '100%' }}>
      <section
        className="surface-card"
        style={{
          padding: '24px 24px 22px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div style={{ maxWidth: 680 }}>
          <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--accent-blue)' }}>
            Frequently Asked Questions
          </span>
          <h1 className="display-heading" style={{ fontSize: 'clamp(1.55rem, 2.7vw, 2.1rem)', margin: '4px 0 8px' }}>
            MedPlus Help &amp; Booking FAQ
          </h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.6 }}>
            Clear answers on finding doctors and hospitals, checking live slots, managing your pass, and protecting your account.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {onOpenGuide && (
            <button type="button" onClick={onOpenGuide} className="btn btn-secondary btn-sm">
              <HelpCircle size={14} />
              <span>How It Works</span>
            </button>
          )}
          <button type="button" onClick={onExploreDirectory} className="btn btn-primary btn-sm">
            <span>Browse Specialists</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </section>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {FAQ_ITEMS.map((item) => {
          const isOpen = openIds.includes(item.id);
          const panelId = `${item.id}-panel`;
          const btnId = `${item.id}-btn`;
          return (
            <div key={item.id} className="surface-card" style={{ overflow: 'hidden' }}>
              <button
                id={btnId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggleItem(item.id)}
                style={{
                  width: '100%',
                  background: 'none',
                  border: 'none',
                  padding: '16px 20px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 16,
                  textAlign: 'left',
                  cursor: 'pointer',
                  color: 'var(--text-main)',
                  fontFamily: 'var(--font-sans)',
                  fontSize: 15,
                  fontWeight: 700,
                }}
              >
                <span>{item.question}</span>
                {isOpen ? (
                  <ChevronUp size={18} color="var(--primary)" style={{ flexShrink: 0 }} aria-hidden="true" />
                ) : (
                  <ChevronDown size={18} color="var(--text-muted)" style={{ flexShrink: 0 }} aria-hidden="true" />
                )}
              </button>

              {isOpen && (
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={btnId}
                  style={{
                    padding: '0 20px 18px',
                    borderTop: '1px solid var(--border-subtle)',
                    paddingTop: 12,
                    fontSize: 13.5,
                    color: 'var(--text-secondary)',
                    lineHeight: 1.65,
                  }}
                >
                  {item.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <section
        className="surface-card"
        style={{
          padding: 18,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <div style={{ fontWeight: 700, fontSize: 14.5, color: 'var(--text-main)' }}>
            Still have questions about using MedPlus?
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            Reach out to the platform maintainer directly by email.
          </div>
        </div>
        <a
          href="mailto:anassidd7256@gmail.com"
          className="btn btn-secondary btn-sm"
        >
          <Mail size={14} />
          <span>Contact Support (anassidd7256@gmail.com)</span>
        </a>
      </section>
    </div>
  );
};
