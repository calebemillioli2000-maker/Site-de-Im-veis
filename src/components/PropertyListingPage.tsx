import React from 'react';
import { ArrowUpDown, Building, RotateCcw, Search } from 'lucide-react';
import { filterAndSortPublicProperties } from '../services/firestoreService';
import {
  Property,
  PropertyFilters,
  PropertyPurpose,
  SortOption,
} from '../types/property';
import { GeometricAccent } from './GeometricAccent';
import { PropertyCard } from './PropertyCard';
import { PropertySearchBar } from './PropertySearchBar';

interface PropertyListingPageProps {
  properties: Property[];
  purpose: PropertyPurpose;
  filters: PropertyFilters;
  sort: SortOption;
  onFiltersChange: (next: PropertyFilters) => void;
  onSortChange: (next: SortOption) => void;
  onSelectProperty: (property: Property) => void;
}

export const PropertyListingPage: React.FC<PropertyListingPageProps> = ({
  properties,
  purpose,
  filters,
  sort,
  onFiltersChange,
  onSortChange,
  onSelectProperty,
}) => {
  const isSale = purpose === 'venda';
  const effectiveFilters: PropertyFilters = { ...filters, purpose };
  const results = filterAndSortPublicProperties(properties, effectiveFilters, sort);

  const handleResetAll = () => {
    onFiltersChange({
      purpose,
      type: 'all',
      city: 'all',
      neighborhood: 'all',
      priceRange: 'all',
      minBedrooms: 0,
      searchQuery: '',
    });
    onSortChange('relevancia');
  };

  return (
    <main className="bg-[#F7F5F2]">
      <section className="relative bg-white border-b border-[#E4DDD8] py-10 sm:py-14 overflow-hidden">
        <GeometricAccent
          variant="section"
          className="absolute right-0 top-0 w-72 h-72 opacity-80"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="max-w-2xl space-y-2.5">
            <p className="text-xs font-semibold tracking-wider text-[#6A1424] uppercase">
              {isSale ? 'Compra e venda' : 'Locação tradicional'}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#3F1C20] text-balance">
              {isSale ? 'Comprar imóveis' : 'Alugar imóveis'}
            </h1>
            <p className="text-sm sm:text-base text-[#6E5451] leading-relaxed">
              {isSale
                ? 'Explore opções residenciais e comerciais disponíveis para aquisição. Utilize os filtros abaixo para refinar sua busca.'
                : 'Imóveis residenciais e comerciais para locação tradicional de longo prazo. Não trabalhamos com aluguel por temporada.'}
            </p>
          </div>

          <PropertySearchBar
            properties={properties}
            filters={effectiveFilters}
            onChange={onFiltersChange}
            lockedPurpose={purpose}
            compact
          />
        </div>
      </section>

      <section className="py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E4DDD8]">
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm font-medium text-[#3F1C20] tabular-nums">
                {results.length === 1
                  ? '1 imóvel disponível encontrado'
                  : `${results.length} imóveis disponíveis encontrados`}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#6E5451] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={filters.searchQuery ?? ''}
                  onChange={(e) =>
                    onFiltersChange({ ...effectiveFilters, searchQuery: e.target.value })
                  }
                  placeholder="Buscar por bairro, título ou código..."
                  aria-label="Buscar imóveis por palavra-chave"
                  className="w-full sm:w-64 min-h-[44px] pl-9 pr-3 py-2 text-sm bg-white border border-[#E4DDD8] rounded-md text-[#3F1C20] placeholder:text-[#6E5451]/70 focus:outline-none focus:border-[#6A1424]"
                />
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="sort-properties"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3F1C20] whitespace-nowrap"
                >
                  <ArrowUpDown className="w-3.5 h-3.5 text-[#6A1424]" aria-hidden="true" />
                  <span>Ordenar:</span>
                </label>
                <select
                  id="sort-properties"
                  value={sort}
                  onChange={(e) => onSortChange(e.target.value as SortOption)}
                  className="min-h-[44px] px-3 py-2 text-sm bg-white border border-[#E4DDD8] rounded-md text-[#3F1C20] focus:outline-none focus:border-[#6A1424]"
                >
                  <option value="relevancia">Relevância</option>
                  <option value="menor_preco">Menor preço</option>
                  <option value="maior_preco">Maior preço</option>
                  <option value="maior_area">Maior área (m²)</option>
                </select>
              </div>
            </div>
          </div>

          {results.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {results.map((property) => (
                <PropertyCard
                  key={property.id}
                  property={property}
                  onSelect={onSelectProperty}
                />
              ))}
            </div>
          ) : (
            <div className="bg-white border border-[#E4DDD8] rounded-lg px-6 py-14 text-center max-w-xl mx-auto space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#F7F5F2] text-[#6A1424] mx-auto flex items-center justify-center">
                <Building className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="font-display text-xl font-bold text-[#3F1C20]">
                Nenhum imóvel encontrado com esses filtros
              </h2>
              <p className="text-sm text-[#6E5451]">
                Experimente ajustar a faixa de preço, cidade ou quantidade de quartos para
                visualizar outras oportunidades disponíveis.
              </p>
              <button
                type="button"
                onClick={handleResetAll}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#6A1424] hover:bg-[#520D1A] rounded-md transition-colors"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Limpar filtros</span>
              </button>
            </div>
          )}
        </div>
      </section>
    </main>
  );
};
