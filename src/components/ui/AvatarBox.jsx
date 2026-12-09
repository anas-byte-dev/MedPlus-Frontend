import React, { useState, useEffect } from 'react';

export const getFirstLastInitials = (name = '') => {
  const cleaned = (name || '')
    .replace(/^(Prof\.\s*\(Dr\.\)|Prof\.|Dr\.)\s*/i, '')
    .replace(/[^A-Za-z0-9\s]/g, ' ')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const AvatarBox = ({
  src,
  name = '',
  size = 48,
  radius = 'var(--radius-md)',
  fontSize,
  fallback,
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  const effectiveFontSize = fontSize || Math.max(11, Math.round(size * 0.34));

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt={name || 'Profile photo'}
        onError={() => setImgError(true)}
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          objectFit: 'cover',
          border: '1.5px solid var(--border)',
          backgroundColor: 'var(--bg-muted)',
          display: 'block',
          flexShrink: 0,
        }}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        backgroundColor: 'var(--bg-muted)',
        border: '1.5px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--primary)',
        fontFamily: 'var(--font-display)',
        fontWeight: 700,
        fontSize: effectiveFontSize,
        flexShrink: 0,
        letterSpacing: '0.02em',
        userSelect: 'none',
      }}
    >
      {fallback || getFirstLastInitials(name)}
    </div>
  );
};
