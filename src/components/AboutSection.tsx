import React from 'react';
import { Building2, Handshake, MapPin, ShieldCheck } from 'lucide-react';
import { SiteSettings } from '../types/property';
import { GeometricAccent } from './GeometricAccent';

interface AboutSectionProps {
  settings: SiteSettings;
  onNavigate?: (route: 'comprar' | 'alugar' | 'contato') => void;
}

const PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Atendimento transparente',
    description:
      'Condução clara em cada etapa da negociação, com orientações objetivas sobre documentação e condições comerciais.',
  },
  {
    icon: Building2,
    title: 'Compra e venda de imóveis',
    description:
      'Seleção criteriosa de casas, apartamentos, terrenos e imóveis comerciais para moradia ou investimento.',
  },
  {
    icon: Handshake,
    title: 'Locação residencial',
    description:
      'Contratos residenciais e comerciais de longo prazo com acompanhamento próximo entre proprietários e locatários.',
  },
  {
    icon: MapPin,
    title: 'Atuação em Guarapari e região',
    description:
      'Base de atendimento em Itapebussu, Guarapari - ES, conectando clientes às melhores regiões do Espírito Santo.',
  },
];

export const AboutSection: React.FC<AboutSectionProps> = ({ settings, onNavigate }) => {
  return (
    <section
      id="sobre-nos"
      className="relative py-16 sm:py-20 bg-white border-y border-[#E4DDD8] overflow-hidden"
    >
      <GeometricAccent
        variant="section"
        className="absolute right-0 top-0 w-72 h-72 sm:w-96 sm:h-96 opacity-90"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div className="flex items-center gap-3.5">
              <img
                src={settings.logoUrl}
                alt={`Emblema da ${settings.brandName}`}
                width={48}
                height={48}
                className="w-12 h-12 object-contain shrink-0 rounded-full"
              />
              <div>
                <p className="text-xs font-semibold tracking-wider text-[#6A1424] uppercase">
                  Sobre a imobiliária
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3F1C20]">
                  {settings.brandName}
                </h2>
              </div>
            </div>

            <p className="text-base sm:text-lg leading-relaxed text-[#3F1C20]">
              {settings.aboutText}
            </p>

            {settings.aboutSecondaryText && (
              <p className="text-sm leading-relaxed text-[#6E5451]">
                {settings.aboutSecondaryText}
              </p>
            )}

            {onNavigate && (
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('comprar')}
                  className="min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#6A1424] hover:bg-[#520D1A] rounded-md transition-colors whitespace-nowrap"
                >
                  Ver imóveis à venda
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('alugar')}
                  className="min-h-[44px] px-5 py-2.5 text-sm font-semibold text-[#3F1C20] bg-[#F7F5F2] hover:bg-[#F1ECE8] border border-[#E4DDD8] rounded-md transition-colors whitespace-nowrap"
                >
                  Ver imóveis para alugar
                </button>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="bg-[#F7F5F2] border border-[#E4DDD8] rounded-lg p-6 space-y-3"
                >
                  <div className="w-10 h-10 rounded-md bg-[#6A1424]/10 text-[#6A1424] flex items-center justify-center">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#3F1C20]">
                    {pillar.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#6E5451]">{pillar.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
