import React, { useState } from 'react';
import { Building2 } from 'lucide-react';
import { PropertyPhoto } from '../types/property';

interface PropertyMediaVisualProps {
  photo?: PropertyPhoto;
  title: string;
  className?: string;
}

export const PropertyMediaVisual: React.FC<PropertyMediaVisualProps> = ({
  photo,
  title,
  className = 'w-full h-full object-cover',
}) => {
  const [hasError, setHasError] = useState(false);

  if (photo?.kind === 'lot_blueprint') {
    return (
      <div
        role="img"
        aria-label={photo.alt}
        className="w-full h-full bg-[#F1ECE8] flex flex-col items-center justify-center p-6 relative overflow-hidden"
      >
        <svg
          viewBox="0 0 360 240"
          className="w-full h-full max-w-[320px]"
          aria-hidden="true"
        >
          <defs>
            <pattern id="lotGrid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="#3F1C20"
                strokeOpacity="0.08"
                strokeWidth="0.75"
              />
            </pattern>
          </defs>
          <rect width="360" height="240" fill="url(#lotGrid)" />
          {/* Lot boundary */}
          <rect
            x="65"
            y="38"
            width="230"
            height="154"
            fill="#FFFFFF"
            fillOpacity="0.85"
            stroke="#6A1424"
            strokeWidth="2"
          />
          {/* Inner setback dashed lines */}
          <rect
            x="83"
            y="56"
            width="194"
            height="118"
            fill="none"
            stroke="#3F1C20"
            strokeOpacity="0.35"
            strokeDasharray="5 4"
            strokeWidth="1"
          />
          {/* Dimension labels */}
          <text
            x="180"
            y="28"
            textAnchor="middle"
            fill="#3F1C20"
            fontSize="11"
            fontWeight="600"
          >
            Testada: 14,00 m
          </text>
          <text
            x="312"
            y="118"
            textAnchor="middle"
            fill="#3F1C20"
            fontSize="11"
            fontWeight="600"
            transform="rotate(90 312 118)"
          >
            30,00 m
          </text>
          <text
            x="180"
            y="112"
            textAnchor="middle"
            fill="#6A1424"
            fontSize="16"
            fontWeight="700"
          >
            420 m²
          </text>
          <text
            x="180"
            y="132"
            textAnchor="middle"
            fill="#6E5451"
            fontSize="10"
          >
            Terreno Plano · Lote Urbano
          </text>
          {/* Street edge */}
          <line x1="25" y1="212" x2="335" y2="212" stroke="#3F1C20" strokeOpacity="0.3" strokeWidth="1.5" />
          <text x="180" y="228" textAnchor="middle" fill="#6E5451" fontSize="10">
            Via Pavimentada
          </text>
        </svg>
      </div>
    );
  }

  if (!photo || hasError) {
    return (
      <div className="w-full h-full bg-[#F1ECE8] flex flex-col items-center justify-center p-6 text-center text-[#6E5451]">
        <Building2 className="w-8 h-8 mb-2 text-[#6A1424]/60" aria-hidden="true" />
        <span className="text-xs font-medium text-[#3F1C20] line-clamp-2">{title}</span>
      </div>
    );
  }

  return (
    <img
      src={photo.url}
      alt={photo.alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setHasError(true)}
      className={className}
    />
  );
};
