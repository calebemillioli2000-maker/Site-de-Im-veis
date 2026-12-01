import React from 'react';
import { Facebook, Instagram, Lock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { SiteSettings } from '../types/property';
import { buildMapsUrl, buildPhoneHref, buildWhatsAppUrl } from '../utils/formatters';
import { AppRoute } from './Navbar';
import { GeometricAccent } from './GeometricAccent';

interface FooterProps {
  settings: SiteSettings;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ settings, onNavigate }) => {
  return (
    <footer className="relative bg-[#3F1C20] text-[#F7F5F2] overflow-hidden">
      <GeometricAccent
        variant="footer"
        className="absolute right-0 bottom-0 w-96 h-64 opacity-70"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 pb-10 border-b border-white/15">
          <div className="lg:col-span-5 space-y-4">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('home');
              }}
              className="inline-flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-white rounded-sm"
            >
              <img
                src={settings.logoUrl}
                alt=""
                width={40}
                height={40}
                className="w-10 h-10 object-contain rounded-full ring-1 ring-white/25"
              />
              <span className="font-display text-2xl font-bold text-white tracking-tight">
                {settings.brandName}
              </span>
            </a>

            <p className="text-sm leading-relaxed text-[#F7F5F2]/80 max-w-md">
              A {settings.brandName} atua com compra, venda e locação residencial de imóveis
              residenciais e comerciais, oferecendo atendimento transparente e próximo para
              ajudar você a encontrar o endereço ideal.
            </p>

            <div className="flex items-center gap-3 pt-1">
              <a
                href={buildWhatsAppUrl(
                  `Olá, gostaria de informações da ${settings.brandName}.`,
                  settings.whatsappNumber,
                )}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`WhatsApp da ${settings.brandName}`}
                className="w-11 h-11 rounded-full bg-white/10 hover:bg-[#6A1424] flex items-center justify-center text-white transition-colors"
              >
                <MessageCircle className="w-5 h-5" aria-hidden="true" />
              </a>
              {settings.facebookUrl && (
                <a
                  href={settings.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Facebook da ${settings.brandName}`}
                  className="w-11 h-11 rounded-full bg-white/10 hover:bg-[#6A1424] flex items-center justify-center text-white transition-colors"
                >
                  <Facebook className="w-5 h-5" aria-hidden="true" />
                </a>
              )}
              {settings.instagramUrl && (
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Instagram da ${settings.brandName}`}
                  className="w-11 h-11 rounded-full bg-white/10 hover:bg-[#6A1424] flex items-center justify-center text-white transition-colors"
                >
                  <Instagram className="w-5 h-5" aria-hidden="true" />
                </a>
              )}
              <a
                href={`mailto:${settings.email}`}
                aria-label={`E-mail da ${settings.brandName}`}
                className="w-11 h-11 rounded-full bg-white/10 hover:bg-[#6A1424] flex items-center justify-center text-white transition-colors"
              >
                <Mail className="w-5 h-5" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">
              Navegação
            </h3>
            <ul className="space-y-2.5 text-sm text-[#F7F5F2]/80">
              <li>
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('home');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Início
                </a>
              </li>
              <li>
                <a
                  href="/comprar"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('comprar');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Comprar imóveis
                </a>
              </li>
              <li>
                <a
                  href="/alugar"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('alugar');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Alugar imóveis
                </a>
              </li>
              <li>
                <a
                  href="/sobre"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('sobre', 'sobre-nos');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Sobre nós
                </a>
              </li>
              <li>
                <a
                  href="/contato"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('contato', 'contato');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Contato
                </a>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-4 space-y-3">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">
              Contato
            </h3>
            <ul className="space-y-3 text-sm text-[#F7F5F2]/80">
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 mt-0.5 text-[#F7F5F2] shrink-0" aria-hidden="true" />
                <a
                  href={buildPhoneHref(settings.phoneDisplay)}
                  className="hover:text-white transition-colors tabular-nums"
                >
                  {settings.phoneDisplay}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 mt-0.5 text-[#F7F5F2] shrink-0" aria-hidden="true" />
                <a
                  href={`mailto:${settings.email}`}
                  className="hover:text-white transition-colors break-all"
                >
                  {settings.email}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 mt-0.5 text-[#F7F5F2] shrink-0" aria-hidden="true" />
                <a
                  href={buildMapsUrl(settings.addressLine1, settings.addressLine2)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors leading-relaxed"
                >
                  {settings.addressLine1}
                  <br />
                  {settings.addressLine2}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#F7F5F2]/65">
          <p>
            © {new Date().getFullYear()} {settings.brandName}. Todos os direitos reservados.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <span>Compra, venda e locação residencial de imóveis · Sem temporada.</span>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('admin');
              }}
              className="inline-flex items-center gap-1.5 text-[#F7F5F2]/75 hover:text-white transition-colors"
            >
              <Lock className="w-3 h-3" aria-hidden="true" />
              <span>Área administrativa</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
