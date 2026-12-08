import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

export const ErrorBanner = ({ message, onRetry, retryLabel = 'Retry' }) => {
  if (!message) return null;
  return (
    <div role="alert" className="error-banner">
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, flex: 1 }}>
        <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <span style={{ fontSize: 13.5, lineHeight: 1.5 }}>{message}</span>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn btn-secondary btn-sm">
          <RefreshCw size={13} />
          <span>{retryLabel}</span>
        </button>
      )}
    </div>
  );
};

export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="empty-state">
    {Icon && <Icon size={34} className="empty-state-icon" />}
    <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>{title}</h3>
    {description && (
      <p style={{ fontSize: 13.5, color: 'var(--text-muted)', maxWidth: 440, margin: 0 }}>
        {description}
      </p>
    )}
    {action}
  </div>
);
