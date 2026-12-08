import React from 'react';

const STATUS_CLASS = {
  CONFIRMED: 'badge-emerald',
  COMPLETED: 'badge-blue',
  CANCELLED: 'badge-rose',
  PENDING: 'badge-amber',
  NO_SHOW: 'badge-rose',
  ROLE_PATIENT: 'badge-secondary',
  ROLE_DOCTOR: 'badge-emerald',
  ROLE_HOSPITAL: 'badge-blue',
  ROLE_TRIAGE_NURSE: 'badge-blue',
  ROLE_ADMIN: 'badge-amber',
};

export const StatusBadge = ({ status, label, icon: Icon }) => {
  const cls = STATUS_CLASS[status] || 'badge-secondary';
  return (
    <span className={`badge ${cls}`}>
      {Icon && <Icon size={12} />}
      <span>{label || status}</span>
    </span>
  );
};
