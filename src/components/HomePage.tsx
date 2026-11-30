import React from 'react';
import { ArrowRight } from 'lucide-react';
import { filterAndSortPublicProperties } from '../services/firestoreService';
import { Property, PropertyFilters, SiteSettings } from '../types/property';
import { AboutSection } from './AboutSection';
import { ContactSection } from './ContactSection';
import { GeometricAccent } from './GeometricAccent';
import { AppRoute } from './Navbar';
import { PropertyCard } from './PropertyCard';
import { PropertySearchBar } from './PropertySearchBar';

interface HomePageProps {
  properties: Property[];
  settings: SiteSettings;
  searchFilters: PropertyFilters;
  onSearchFiltersChange: (next: PropertyFilters) => void;
  onSearchSubmit: (filters: PropertyFilters) => void;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
  onSelectProperty: (property: Property) => void;
  contactSubject: string;
  relatedProperty?: { id: string; code: string; title: string };
}

export const HomePage: React.FC<HomePageProps> = ({
  properties,
  settings,
  searchFilters,
  onSearchFiltersChange,
  onSearchSubmit,
  onNavigate,
  onSelectProperty,
  contactSubject,
  relatedProperty,
}) => {
  const featuredSale = filterAndSortPublicProperties(
    properties.filter((p) => p.featured),
    { purpose: 'venda' },
    'relevancia',
  );
  const saleProperties = (
    featuredSale.length > 0
      ? featuredSale
      : filterAndSortPublicProperties(properties, { purpose: 'venda' }, 'relevancia')
  ).slice(0, 3);

  const featuredRent = filterAndSortPublicProperties(
    properties.filter((p) => p.featured),
    { purpose: 'aluguel' },
    'relevancia',
  );
  const rentProperties = (
    featuredRent.length > 0
      ? featuredRent
      : filterAndSortPublicProperties(properties, { purpose: 'aluguel' }, 'relevancia')
  ).slice(0, 3);

  return (
    <main>
      {/* Hero Section */}
      <section className="relative bg-white border-b border-[#E4DDD8] overflow-hidden">
        <GeometricAccent
          variant="hero"
          className="absolute left-0 top-0 w-full h-full opacity-90"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 sm:pt-14 sm:pb-16 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="space-y-4">
                <p className="text-xs font-semibold tracking-wider text-[#6A1424] uppercase">
                  Compra, venda e locação tradicional
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#3F1C20] leading-[1.12] tracking-tight text-balance">
                  Encontre o imóvel ideal para você.
                </h1>
                <p className="text-base sm:text-lg text-[#6E5451] leading-relaxed max-w-xl">
                  Seu próximo endereço começa aqui. Conheça nossas oportunidades de compra e
                  locação.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('comprar')}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#6A1424] hover:bg-[#520D1A] rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6A1424]"
                >
                  <span>Encontrar imóvel para comprar</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('alugar')}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-[#3F1C20] bg-[#F7F5F2] hover:bg-[#F1ECE8] border border-[#3F1C20]/25 rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6A1424]"
                >
                  <span>Encontrar imóvel para alugar</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[260px] sm:min-h-[340px] rounded-lg overflow-hidden border border-[#E4DDD8] bg-[#F1ECE8]">
                <img
                  src="/src/assets/images/hero_millioli_residence_1796066780177.jpg"
                  alt={`Residência contemporânea apresentada pela ${settings.brandName}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          <div>
            <PropertySearchBar
              properties={properties}
              filters={searchFilters}
              onChange={onSearchFiltersChange}
              onSubmit={onSearchSubmit}
            />
          </div>
        </div>
      </section>

      {/* Featured Properties Section */}
      <section id="imoveis-destaque" className="py-16 sm:py-20 bg-[#F7F5F2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E4DDD8] pb-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#6A1424] uppercase">
                Portfólio selecionado
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3F1C20]">
                Imóveis em destaque
              </h2>
              <p className="text-sm text-[#6E5451]">
                Oportunidades selecionadas, separadas claramente entre venda e locação
                tradicional.
              </p>
            </div>
          </div>

          {/* VENDA */}
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[#3F1C20]">
                  Imóveis à venda
                </h3>
                <p className="text-xs sm:text-sm text-[#6E5451]">
                  Oportunidades residenciais, comerciais e terrenos para aquisição
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('comprar')}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#6A1424] hover:text-[#520D1A] transition-colors whitespace-nowrap"
              >
                <span>Ver todos para comprar</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {saleProperties.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {saleProperties.map((property) => (
                  <PropertyCard
                    key={property.id}
                    property={property}
                    onSelect={onSelectProperty}
                  />
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#6E5451] bg-white border border-[#E4DDD8] rounded-lg p-6">
                Nenhum imóvel para venda publicado no momento.
              </p>
            )}
          </div>

          {/* ALUGUEL TRADICIONAL */}
          <div className="space-y-6 pt-6 border-t border-[#E4DDD8]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[#3F1C20]">
                  Imóveis para alugar (Locação tradicional)
                </h3>
                <p className="text-xs sm:text-sm text-[#6E5451]">
                  Contratos tradicionais residenciais e comerciais · Não trabalhamos com
                  temporada
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('alugar')}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#6A1424] hover:text-[#520D1A] transition-colors whitespace-nowrap"
              >
                <span>Ver todos para alugar</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {rentProperties.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {rentProperties.map((property) => (
                  <PropertyCard
                    key={property.id}
                    property={property}
                    onSelect={onSelectProperty}
                  />
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#6E5451] bg-white border border-[#E4DDD8] rounded-lg p-6">
                Nenhum imóvel para locação tradicional publicado no momento.
              </p>
            )}
          </div>
        </div>
      </section>

      <AboutSection settings={settings} onNavigate={(route) => onNavigate(route)} />

      <ContactSection
        settings={settings}
        initialSubject={contactSubject}
        relatedProperty={relatedProperty}
      />
    </main>
  );
};
