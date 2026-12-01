import React from 'react';
import { Bath, BedDouble, Car, Maximize2, MapPin } from 'lucide-react';
import { Property } from '../types/property';
import { formatPropertyPrice } from '../utils/formatters';
import { PropertyMediaVisual } from './PropertyMediaVisual';

interface PropertyCardProps {
  property: Property;
  onSelect: (property: Property) => void;
}

export const PropertyCard: React.FC<PropertyCardProps> = ({ property, onSelect }) => {
  const isSale = property.purpose === 'venda';
  const mainPhoto = property.photos[0];

  return (
    <article className="group bg-white border border-[#E4DDD8] rounded-lg overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#6A1424]/40">
      {/* 4:3 Media Frame */}
      <button
        type="button"
        onClick={() => onSelect(property)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#F1ECE8] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6A1424]"
        aria-label={`Ver detalhes de ${property.title}`}
      >
        <PropertyMediaVisual
          photo={mainPhoto}
          title={property.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {/* Clean corner architectural tag (no pill capsule) */}
        <div
          className={`absolute top-0 left-0 px-3 py-1.5 text-xs font-semibold tracking-wide text-white ${
            isSale ? 'bg-[#6A1424]' : 'bg-[#3F1C20]'
          }`}
        >
          {isSale ? 'Venda' : 'Locação residencial'}
        </div>
      </button>

      {/* Card Content */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          {/* Quiet unboxed metadata line */}
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#6E5451]">
            <span>{property.type}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Cód. {property.code}</span>
          </div>

          <h3 className="font-display text-lg font-semibold leading-snug text-[#3F1C20] line-clamp-2">
            {property.title}
          </h3>

          <p className="flex items-center gap-1.5 text-sm text-[#6E5451]">
            <MapPin className="w-4 h-4 shrink-0 text-[#6A1424]" aria-hidden="true" />
            <span className="truncate">
              {property.neighborhood}, {property.city} - {property.state}
            </span>
          </p>
        </div>

        <div className="space-y-4 pt-3 border-t border-[#E4DDD8]">
          {/* Price */}
          <div>
            <p className="text-xs text-[#6E5451]">
              {isSale ? 'Valor de venda' : 'Locação mensal'}
            </p>
            <p className="text-xl font-bold text-[#6A1424] tabular-nums">
              {formatPropertyPrice(property.price, property.purpose)}
            </p>
          </div>

          {/* Specs Grid */}
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-[#3F1C20]">
            <div className="flex items-center gap-1.5">
              <BedDouble className="w-4 h-4 text-[#6E5451] shrink-0" aria-hidden="true" />
              <dt className="sr-only">Quartos</dt>
              <dd className="tabular-nums whitespace-nowrap">
                {property.bedrooms > 0 ? `${property.bedrooms} qts` : '—'}
              </dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Bath className="w-4 h-4 text-[#6E5451] shrink-0" aria-hidden="true" />
              <dt className="sr-only">Banheiros</dt>
              <dd className="tabular-nums whitespace-nowrap">
                {property.bathrooms > 0 ? `${property.bathrooms} banh.` : '—'}
              </dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Car className="w-4 h-4 text-[#6E5451] shrink-0" aria-hidden="true" />
              <dt className="sr-only">Vagas de garagem</dt>
              <dd className="tabular-nums whitespace-nowrap">
                {property.garageSpots > 0 ? `${property.garageSpots} vag.` : '—'}
              </dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Maximize2 className="w-4 h-4 text-[#6E5451] shrink-0" aria-hidden="true" />
              <dt className="sr-only">Área</dt>
              <dd className="tabular-nums whitespace-nowrap">{property.areaSqm} m²</dd>
            </div>
          </dl>

          {/* Primary Card Action */}
          <button
            type="button"
            onClick={() => onSelect(property)}
            className="w-full min-h-[44px] px-4 py-2.5 text-sm font-semibold text-[#6A1424] bg-[#F7F5F2] hover:bg-[#6A1424] hover:text-white border border-[#6A1424]/25 rounded-md transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6A1424]"
          >
            Ver detalhes
          </button>
        </div>
      </div>
    </article>
  );
};
