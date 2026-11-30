import React, { useMemo } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import {
  PriceRangeKey,
  Property,
  PropertyFilters,
  PropertyPurpose,
  PropertyType,
} from '../types/property';

interface PropertySearchBarProps {
  properties: Property[];
  filters: PropertyFilters;
  onChange: (next: PropertyFilters) => void;
  onSubmit?: (filters: PropertyFilters) => void;
  lockedPurpose?: PropertyPurpose;
  compact?: boolean;
}

const PROPERTY_TYPES: (PropertyType | 'all')[] = [
  'all',
  'Casa',
  'Apartamento',
  'Terreno',
  'Sala Comercial',
  'Loja',
  'Galpão',
  'Outros',
];

const VENDA_PRICE_OPTIONS: { value: PriceRangeKey; label: string }[] = [
  { value: 'all', label: 'Qualquer valor' },
  { value: 'venda_up_to_500k', label: 'Até R$ 500 mil' },
  { value: 'venda_500k_1m', label: 'R$ 500 mil a R$ 1 milhão' },
  { value: 'venda_above_1m', label: 'Acima de R$ 1 milhão' },
];

const ALUGUEL_PRICE_OPTIONS: { value: PriceRangeKey; label: string }[] = [
  { value: 'all', label: 'Qualquer valor' },
  { value: 'aluguel_up_to_2500', label: 'Até R$ 2.500/mês' },
  { value: 'aluguel_2500_4000', label: 'R$ 2.500 a R$ 4.000/mês' },
  { value: 'aluguel_above_4000', label: 'Acima de R$ 4.000/mês' },
];

export const PropertySearchBar: React.FC<PropertySearchBarProps> = ({
  properties,
  filters,
  onChange,
  onSubmit,
  lockedPurpose,
  compact = false,
}) => {
  const activePurpose = lockedPurpose ?? (filters.purpose === 'aluguel' ? 'aluguel' : 'venda');

  const cities = useMemo(() => {
    const scope = properties.filter((p) =>
      activePurpose ? p.purpose === activePurpose : true,
    );
    return Array.from(new Set(scope.map((p) => p.city).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b, 'pt-BR'),
    );
  }, [properties, activePurpose]);

  const neighborhoods = useMemo(() => {
    const scope = properties.filter((p) => {
      const matchPurpose = activePurpose ? p.purpose === activePurpose : true;
      const matchCity = filters.city && filters.city !== 'all' ? p.city === filters.city : true;
      return matchPurpose && matchCity;
    });
    return Array.from(new Set(scope.map((p) => p.neighborhood).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b, 'pt-BR'),
    );
  }, [properties, activePurpose, filters.city]);

  const priceOptions =
    activePurpose === 'aluguel' ? ALUGUEL_PRICE_OPTIONS : VENDA_PRICE_OPTIONS;

  const handlePurposeChange = (purpose: PropertyPurpose) => {
    onChange({
      ...filters,
      purpose,
      city: 'all',
      neighborhood: 'all',
      priceRange: 'all',
    });
  };

  const handleCityChange = (city: string) => {
    onChange({
      ...filters,
      city,
      neighborhood: 'all',
    });
  };

  const handleReset = () => {
    const reset: PropertyFilters = {
      purpose: lockedPurpose ?? 'venda',
      type: 'all',
      city: 'all',
      neighborhood: 'all',
      priceRange: 'all',
      minBedrooms: 0,
      searchQuery: '',
    };
    onChange(reset);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit?.(filters);
  };

  const hasActiveFilter =
    (filters.type && filters.type !== 'all') ||
    (filters.city && filters.city !== 'all') ||
    (filters.neighborhood && filters.neighborhood !== 'all') ||
    (filters.priceRange && filters.priceRange !== 'all') ||
    (filters.minBedrooms && filters.minBedrooms > 0) ||
    Boolean(filters.searchQuery?.trim());

  return (
    <form
      onSubmit={handleFormSubmit}
      aria-label="Pesquisar imóveis"
      className={`bg-white border border-[#E4DDD8] rounded-lg ${
        compact ? 'p-4 sm:p-5' : 'p-5 sm:p-6 shadow-sm'
      }`}
    >
      {!lockedPurpose && (
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-[#E4DDD8]">
          <div
            role="group"
            aria-label="Finalidade do imóvel"
            className="inline-flex p-1 bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
          >
            <button
              type="button"
              onClick={() => handlePurposeChange('venda')}
              className={`min-h-[40px] px-4 py-1.5 text-sm font-semibold rounded transition-colors whitespace-nowrap ${
                activePurpose === 'venda'
                  ? 'bg-[#6A1424] text-white'
                  : 'text-[#3F1C20] hover:text-[#6A1424]'
              }`}
            >
              Comprar (Venda)
            </button>
            <button
              type="button"
              onClick={() => handlePurposeChange('aluguel')}
              className={`min-h-[40px] px-4 py-1.5 text-sm font-semibold rounded transition-colors whitespace-nowrap ${
                activePurpose === 'aluguel'
                  ? 'bg-[#6A1424] text-white'
                  : 'text-[#3F1C20] hover:text-[#6A1424]'
              }`}
            >
              Alugar (Tradicional)
            </button>
          </div>
          <span className="text-xs text-[#6E5451]">
            Venda e locação tradicional residencial ou comercial
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5 items-end">
        <div>
          <label
            htmlFor="filter-type"
            className="block text-xs font-semibold text-[#3F1C20] mb-1.5"
          >
            Tipo de imóvel
          </label>
          <select
            id="filter-type"
            value={filters.type ?? 'all'}
            onChange={(e) =>
              onChange({ ...filters, type: e.target.value as PropertyType | 'all' })
            }
            className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md text-[#3F1C20] focus:outline-none focus:border-[#6A1424]"
          >
            {PROPERTY_TYPES.map((type) => (
              <option key={type} value={type}>
                {type === 'all' ? 'Todos os tipos' : type}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-city"
            className="block text-xs font-semibold text-[#3F1C20] mb-1.5"
          >
            Cidade
          </label>
          <select
            id="filter-city"
            value={filters.city ?? 'all'}
            onChange={(e) => handleCityChange(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md text-[#3F1C20] focus:outline-none focus:border-[#6A1424]"
          >
            <option value="all">Todas as cidades</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-neighborhood"
            className="block text-xs font-semibold text-[#3F1C20] mb-1.5"
          >
            Bairro
          </label>
          <select
            id="filter-neighborhood"
            value={filters.neighborhood ?? 'all'}
            onChange={(e) => onChange({ ...filters, neighborhood: e.target.value })}
            className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md text-[#3F1C20] focus:outline-none focus:border-[#6A1424]"
          >
            <option value="all">Todos os bairros</option>
            {neighborhoods.map((nb) => (
              <option key={nb} value={nb}>
                {nb}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-price"
            className="block text-xs font-semibold text-[#3F1C20] mb-1.5"
          >
            Faixa de preço
          </label>
          <select
            id="filter-price"
            value={filters.priceRange ?? 'all'}
            onChange={(e) =>
              onChange({ ...filters, priceRange: e.target.value as PriceRangeKey })
            }
            className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md text-[#3F1C20] focus:outline-none focus:border-[#6A1424]"
          >
            {priceOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-bedrooms"
            className="block text-xs font-semibold text-[#3F1C20] mb-1.5"
          >
            Quartos
          </label>
          <select
            id="filter-bedrooms"
            value={filters.minBedrooms ?? 0}
            onChange={(e) =>
              onChange({ ...filters, minBedrooms: Number(e.target.value) })
            }
            className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md text-[#3F1C20] focus:outline-none focus:border-[#6A1424]"
          >
            <option value={0}>Qualquer quantidade</option>
            <option value={1}>1+ quarto</option>
            <option value={2}>2+ quartos</option>
            <option value={3}>3+ quartos</option>
            <option value={4}>4+ quartos</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#6A1424] hover:bg-[#520D1A] rounded-md transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6A1424]"
          >
            <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Buscar</span>
          </button>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleReset}
              title="Limpar filtros"
              aria-label="Limpar todos os filtros"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center border border-[#E4DDD8] bg-[#F7F5F2] hover:bg-[#F1ECE8] text-[#3F1C20] rounded-md transition-colors"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </form>
  );
};
