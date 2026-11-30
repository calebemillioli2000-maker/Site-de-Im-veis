import React from 'react';

interface GeometricAccentProps {
  variant?: 'hero' | 'section' | 'footer';
  className?: string;
}

/**
 * Discrete faceted geometric pattern inspired by the Millioli Imóveis
 * institutional visual identity. Purely decorative (aria-hidden).
 */
export const GeometricAccent: React.FC<GeometricAccentProps> = ({
  variant = 'section',
  className = '',
}) => {
  if (variant === 'hero') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 600 600"
        preserveAspectRatio="none"
        className={`pointer-events-none select-none ${className}`}
      >
        <polygon points="0,0 600,0 440,340 120,260" fill="#6A1424" fillOpacity="0.06" />
        <polygon points="600,0 600,600 440,340" fill="#941529" fillOpacity="0.07" />
        <polygon points="120,260 440,340 260,600 0,480" fill="#3F1C20" fillOpacity="0.04" />
        <polygon points="440,340 600,600 260,600" fill="#520D1A" fillOpacity="0.05" />
        <line x1="120" y1="260" x2="440" y2="340" stroke="#6A1424" strokeOpacity="0.12" strokeWidth="1" />
        <line x1="440" y1="340" x2="600" y2="0" stroke="#941529" strokeOpacity="0.12" strokeWidth="1" />
      </svg>
    );
  }

  if (variant === 'footer') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 480 320"
        preserveAspectRatio="none"
        className={`pointer-events-none select-none ${className}`}
      >
        <polygon points="160,0 480,0 480,190 280,140" fill="#6A1424" fillOpacity="0.45" />
        <polygon points="280,140 480,190 480,320 120,320" fill="#941529" fillOpacity="0.32" />
        <polygon points="0,320 160,0 280,140 120,320" fill="#520D1A" fillOpacity="0.55" />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 400 400"
      preserveAspectRatio="none"
      className={`pointer-events-none select-none ${className}`}
    >
      <polygon points="400,0 400,260 210,160" fill="#6A1424" fillOpacity="0.05" />
      <polygon points="400,260 400,400 120,400 210,160" fill="#941529" fillOpacity="0.04" />
      <line x1="210" y1="160" x2="400" y2="260" stroke="#6A1424" strokeOpacity="0.1" strokeWidth="1" />
    </svg>
  );
};
