import React from 'react';

export const SkeletonBlock = ({ width = '100%', height = 16, radius = 8, style = {} }) => (
  <div
    className="skeleton-shimmer"
    style={{ width, height, borderRadius: radius, ...style }}
    aria-hidden="true"
  />
);

export const DoctorCardSkeleton = () => (
  <div className="surface-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
      <SkeletonBlock width="42%" height={20} radius={999} />
      <SkeletonBlock width="24%" height={20} radius={999} />
    </div>
    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
      <SkeletonBlock width={44} height={44} radius={10} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <SkeletonBlock width="72%" height={16} />
        <SkeletonBlock width="55%" height={12} />
      </div>
    </div>
    <SkeletonBlock width="100%" height={56} radius={10} />
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <SkeletonBlock width="58%" height={14} />
      <SkeletonBlock width="18%" height={16} />
    </div>
    <SkeletonBlock width="100%" height={36} radius={8} />
  </div>
);

export const ListSkeleton = ({ rows = 4 }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="surface-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
          <SkeletonBlock width="38%" height={16} />
          <SkeletonBlock width="18%" height={20} radius={999} />
        </div>
        <SkeletonBlock width="70%" height={13} />
        <SkeletonBlock width="48%" height={12} />
      </div>
    ))}
  </div>
);
