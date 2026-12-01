import React, { useState } from 'react';
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Mail,
  MapPin,
  Maximize2,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { Property, SiteSettings } from '../types/property';
import {
  buildPhoneHref,
  buildWhatsAppUrl,
  formatCurrencyBRL,
  formatPropertyPrice,
} from '../utils/formatters';
import { PropertyMediaVisual } from './PropertyMediaVisual';

interface PropertyDetailPageProps {
  property: Property;
  settings: SiteSettings;
  onBack: (purpose: Property['purpose']) => void;
  onInquire: (property: Property) => void;
}

export const PropertyDetailPage: React.FC<PropertyDetailPageProps> = ({
  property,
  settings,
  onBack,
  onInquire,
}) => {
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const isSale = property.purpose === 'venda';
  const photos = property.photos;
  const activePhoto = photos[activePhotoIndex] ?? photos[0];

  const handlePrev = () => {
    setActivePhotoIndex((prev) => (prev === 0 ? photos.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActivePhotoIndex((prev) => (prev === photos.length - 1 ? 0 : prev + 1));
  };

  const whatsappMessage = `Olá, gostaria de mais informações sobre o imóvel ${property.code} — ${property.title} (${property.neighborhood}, ${property.city}).`;

  const fullStreetDisplay =
    property.showFullAddress && property.street
      ? [
          property.street,
          property.streetNumber,
          property.complement,
          property.zipCode ? `CEP ${property.zipCode}` : '',
        ]
          .filter(Boolean)
          .join(', ')
      : property.addressHint;

  return (
    <main className="py-8 sm:py-12 bg-[#F7F5F2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onBack(property.purpose)}
            className="min-h-[44px] inline-flex items-center gap-2 px-3 py-2 -ml-3 text-sm font-semibold text-[#3F1C20] hover:text-[#6A1424] rounded-md transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>
              Voltar para {isSale ? 'imóveis à venda' : 'imóveis para alugar'}
            </span>
          </button>

          <div className="flex items-center gap-2 text-xs text-[#6E5451]">
            <span>{isSale ? 'Compra e Venda' : 'Locação Residencial'}</span>
            <span aria-hidden="true">·</span>
            <span>{property.type}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums font-medium text-[#3F1C20]">
              Código {property.code}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-[#E4DDD8] rounded-lg overflow-hidden">
              <div className="relative aspect-[16/10] bg-[#F1ECE8]">
                <PropertyMediaVisual
                  photo={activePhoto}
                  title={property.title}
                  className="w-full h-full object-cover"
                />

                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={handlePrev}
                      aria-label="Foto anterior"
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/90 hover:bg-white text-[#3F1C20] flex items-center justify-center shadow-sm transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      aria-label="Próxima foto"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/90 hover:bg-white text-[#3F1C20] flex items-center justify-center shadow-sm transition-colors"
                    >
                      <ChevronRight className="w-5 h-5" aria-hidden="true" />
                    </button>
                    <div className="absolute bottom-3 right-3 bg-[#3F1C20]/85 text-white text-xs font-medium px-2.5 py-1 rounded tabular-nums">
                      {activePhotoIndex + 1} / {photos.length}
                    </div>
                  </>
                )}
              </div>

              {photos.length > 1 && (
                <div className="p-3 bg-white border-t border-[#E4DDD8] grid grid-cols-3 sm:grid-cols-4 gap-3">
                  {photos.map((photo, index) => {
                    const isActive = index === activePhotoIndex;
                    return (
                      <button
                        key={photo.id}
                        type="button"
                        onClick={() => setActivePhotoIndex(index)}
                        aria-label={`Visualizar imagem ${index + 1}`}
                        className={`aspect-[4/3] rounded overflow-hidden border-2 transition-all ${
                          isActive
                            ? 'border-[#6A1424] opacity-100'
                            : 'border-transparent opacity-70 hover:opacity-100'
                        }`}
                      >
                        <PropertyMediaVisual
                          photo={photo}
                          title={photo.alt}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="bg-white border border-[#E4DDD8] rounded-lg p-6 sm:p-8 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#3F1C20]">
                Descrição do imóvel
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-[#3F1C20]/90 whitespace-pre-line">
                {property.description}
              </p>
              {property.otherCharacteristics && (
                <p className="text-sm text-[#6E5451] pt-2 border-t border-[#E4DDD8]">
                  <strong>Outras características:</strong> {property.otherCharacteristics}
                </p>
              )}
              {property.additionalInfo && (
                <p className="text-sm text-[#6E5451]">
                  <strong>Informações adicionais:</strong> {property.additionalInfo}
                </p>
              )}
            </div>

            {property.features.length > 0 && (
              <div className="bg-white border border-[#E4DDD8] rounded-lg p-6 sm:p-8 space-y-4">
                <h2 className="font-display text-xl font-bold text-[#3F1C20]">
                  Características e diferenciais
                </h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {property.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-2.5 text-sm text-[#3F1C20]"
                    >
                      <Check
                        className="w-4 h-4 mt-0.5 text-[#6A1424] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
            <div className="bg-white border border-[#E4DDD8] rounded-lg p-6 sm:p-7 space-y-6">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[#6A1424] uppercase">
                  <span>{isSale ? 'Disponível para venda' : 'Locação residencial'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{property.type}</span>
                </div>

                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3F1C20] leading-tight text-balance">
                  {property.title}
                </h1>

                <div className="flex items-start gap-2 text-sm text-[#6E5451]">
                  <MapPin
                    className="w-4 h-4 mt-0.5 text-[#6A1424] shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-medium text-[#3F1C20]">
                      {property.neighborhood}, {property.city} - {property.state}
                    </p>
                    {fullStreetDisplay && (
                      <p className="text-xs text-[#6E5451]">{fullStreetDisplay}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="py-4 border-y border-[#E4DDD8] space-y-2">
                <p className="text-xs font-medium text-[#6E5451]">
                  {isSale ? 'Valor de venda' : 'Valor da locação mensal'}
                </p>
                <p className="text-3xl font-bold text-[#6A1424] tabular-nums">
                  {formatPropertyPrice(property.price, property.purpose)}
                </p>
                {(property.condoFee || property.iptuAnnual || property.otherFees) && (
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#6E5451] pt-1 tabular-nums">
                    {property.condoFee ? (
                      <span>Condomínio aprox.: {formatCurrencyBRL(property.condoFee)}/mês</span>
                    ) : null}
                    {property.iptuAnnual ? (
                      <span>IPTU anual aprox.: {formatCurrencyBRL(property.iptuAnnual)}</span>
                    ) : null}
                    {property.otherFees ? (
                      <span>Outras taxas: {formatCurrencyBRL(property.otherFees)}</span>
                    ) : null}
                  </div>
                )}
              </div>

              <dl className="grid grid-cols-2 gap-4">
                <div className="bg-[#F7F5F2] border border-[#E4DDD8] rounded-md p-3.5">
                  <dt className="text-xs text-[#6E5451] flex items-center gap-1.5">
                    <BedDouble className="w-3.5 h-3.5 text-[#6A1424]" aria-hidden="true" />
                    <span>Quartos</span>
                  </dt>
                  <dd className="mt-1 text-base font-bold text-[#3F1C20] tabular-nums">
                    {property.bedrooms > 0
                      ? `${property.bedrooms}${property.suites ? ` (${property.suites} suíte${property.suites > 1 ? 's' : ''})` : ''}`
                      : 'Não se aplica'}
                  </dd>
                </div>

                <div className="bg-[#F7F5F2] border border-[#E4DDD8] rounded-md p-3.5">
                  <dt className="text-xs text-[#6E5451] flex items-center gap-1.5">
                    <Bath className="w-3.5 h-3.5 text-[#6A1424]" aria-hidden="true" />
                    <span>Banheiros</span>
                  </dt>
                  <dd className="mt-1 text-base font-bold text-[#3F1C20] tabular-nums">
                    {property.bathrooms > 0 ? property.bathrooms : 'Não se aplica'}
                  </dd>
                </div>

                <div className="bg-[#F7F5F2] border border-[#E4DDD8] rounded-md p-3.5">
                  <dt className="text-xs text-[#6E5451] flex items-center gap-1.5">
                    <Car className="w-3.5 h-3.5 text-[#6A1424]" aria-hidden="true" />
                    <span>Vagas</span>
                  </dt>
                  <dd className="mt-1 text-base font-bold text-[#3F1C20] tabular-nums">
                    {property.garageSpots > 0 ? property.garageSpots : 'Não se aplica'}
                  </dd>
                </div>

                <div className="bg-[#F7F5F2] border border-[#E4DDD8] rounded-md p-3.5">
                  <dt className="text-xs text-[#6E5451] flex items-center gap-1.5">
                    <Maximize2 className="w-3.5 h-3.5 text-[#6A1424]" aria-hidden="true" />
                    <span>Área</span>
                  </dt>
                  <dd className="mt-1 text-base font-bold text-[#3F1C20] tabular-nums">
                    {property.areaSqm} m²
                    {property.builtAreaSqm && property.builtAreaSqm !== property.areaSqm
                      ? ` (${property.builtAreaSqm} m² constr.)`
                      : ''}
                  </dd>
                </div>
              </dl>

              <div className="space-y-3 pt-2">
                <a
                  href={buildWhatsAppUrl(whatsappMessage, settings.whatsappNumber)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[48px] w-full flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#6A1424] hover:bg-[#520D1A] rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6A1424]"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Falar pelo WhatsApp sobre este imóvel</span>
                </a>

                <button
                  type="button"
                  onClick={() => onInquire(property)}
                  className="min-h-[44px] w-full flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#6A1424] bg-[#F7F5F2] hover:bg-[#F1ECE8] border border-[#6A1424]/25 rounded-md transition-colors"
                >
                  <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Solicitar informações por formulário</span>
                </button>

                <div className="pt-2 flex items-center justify-between text-xs text-[#6E5451]">
                  <span>Atendimento {settings.brandName}</span>
                  <a
                    href={buildPhoneHref(settings.phoneDisplay)}
                    className="inline-flex items-center gap-1 font-semibold text-[#3F1C20] hover:text-[#6A1424] tabular-nums"
                  >
                    <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{settings.phoneDisplay}</span>
                  </a>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
};
