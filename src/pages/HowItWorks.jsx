import React from 'react';
import {
  Building2,
  Stethoscope,
  CalendarClock,
  UserCheck,
  ClipboardCheck,
  FileCheck2,
  ListChecks,
  ArrowRight,
  HelpCircle,
  AlertCircle,
} from 'lucide-react';

const STEPS = [
  {
    number: '01',
    title: 'Explore Hospitals',
    icon: Building2,
    description:
      'Switch to the Hospitals view in the directory to search by facility name or location, compare specialist ratings and fee ranges, and open a hospital profile to see all affiliated departments.',
  },
  {
    number: '02',
    title: 'Find a Doctor',
    icon: Stethoscope,
    description:
      'Filter verified specialists by Country, State, City (or Live GPS), specialty, hospital, minimum rating, experience, fee range, and OPD availability days.',
  },
  {
    number: '03',
    title: 'Choose Appointment Details',
    icon: CalendarClock,
    description:
      'Open a doctor’s profile to inspect live 30-minute Asia/Kolkata (IST) slot availability for your chosen date and check the consultation fee before booking.',
  },
  {
    number: '04',
    title: 'Login or Register',
    icon: UserCheck,
    description:
      'Sign in to your account (or register as a Patient, Doctor, or Hospital). Guests can browse all specialists and check an existing booking pass, while reserving a slot requires authentication.',
  },
  {
    number: '05',
    title: 'Review and Confirm',
    icon: ClipboardCheck,
    description:
      'Enter mandatory patient contact details, confirm the doctor, hospital, date, time, and fee. Server-side row locking ensures only one patient can claim a given slot.',
  },
  {
    number: '06',
    title: 'Booking Confirmation',
    icon: FileCheck2,
    description:
      'Receive immediate confirmation with a unique MED-APT booking reference, viewable in My Consultations / My Passes and downloadable as a printable PDF OPD pass.',
  },
  {
    number: '07',
    title: 'Manage Appointment',
    icon: ListChecks,
    description:
      'View upcoming and past consultation statuses (Confirmed, Completed, Cancelled). If your plans change, cancel your confirmed pass to immediately reopen the slot, then book a new preferred time.',
  },
];

export const HowItWorks = ({ onExploreDirectory, onOpenFaq }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, width: '100%' }}>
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
            Appointment Guide
          </span>
          <h1 className="display-heading" style={{ fontSize: 'clamp(1.55rem, 2.7vw, 2.1rem)', margin: '4px 0 8px' }}>
            How It Works — How to Book an Appointment
          </h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.6 }}>
            Follow these seven straightforward steps to compare hospitals and doctors, check live OPD slot times, reserve a consultation pass, and manage your visit.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {onOpenFaq && (
            <button type="button" onClick={onOpenFaq} className="btn btn-secondary btn-sm">
              <HelpCircle size={14} />
              <span>View FAQ</span>
            </button>
          )}
          <button type="button" onClick={onExploreDirectory} className="btn btn-primary btn-sm">
            <span>Book Appointment</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </section>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
          gap: 16,
        }}
      >
        {STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <article
              key={step.number}
              className="surface-card"
              style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <span
                  className="mono-code"
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    padding: '3px 9px',
                    borderRadius: 'var(--radius-xs)',
                    backgroundColor: 'var(--accent-blue-light)',
                    color: 'var(--accent-blue)',
                  }}
                >
                  Step {step.number}
                </span>
                <Icon size={18} color="var(--primary)" aria-hidden="true" />
              </div>

              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                {step.title}
              </h2>
              <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55 }}>
                {step.description}
              </p>
            </article>
          );
        })}
      </div>

      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
          gap: 16,
        }}
      >
        <div className="surface-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0 }}>Checking Your Confirmation</h3>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55 }}>
            Once confirmed, your booking immediately displays your <code>MED-APT-...</code> reference. You can view your full history under <strong>My Appointments / My Passes</strong> when signed in, or look up any booking status on the <strong>Track Pass</strong> screen using your reference code.
          </p>
        </div>

        <div className="surface-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
            <AlertCircle size={15} color="var(--warning)" />
            <span>What If a Booking Fails?</span>
          </h3>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55 }}>
            If another patient books the exact slot milliseconds earlier, MedPlus returns a slot conflict notice and refreshes availability so you can select an adjacent open time. Also verify you are signed in and choosing a future date matching the doctor’s OPD days.
          </p>
        </div>

        <div className="surface-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0 }}>How Cancellation &amp; Rebooking Work</h3>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55 }}>
            Confirmed appointments can be cancelled from your signed-in dashboard or via <strong>Track Pass</strong> (after verifying your registered phone number). Cancelling releases the time slot right away so you can book a different slot or physician cleanly.
          </p>
        </div>
      </section>
    </div>
  );
};
