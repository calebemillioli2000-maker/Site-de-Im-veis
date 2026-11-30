import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { SiteSettings } from '../types/property';
import { buildWhatsAppUrl } from '../utils/formatters';

export type AppRoute = 'home' | 'comprar' | 'alugar' | 'sobre' | 'contato' | 'imovel' | 'admin';

interface NavbarProps {
  currentRoute: AppRoute;
  settings: SiteSettings;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
}

const NAV_ITEMS: { id: AppRoute; label: string; sectionId?: string }[] = [
  { id: 'home', label: 'Início' },
  { id: 'comprar', label: 'Comprar imóveis' },
  { id: 'alugar', label: 'Alugar imóveis' },
  { id: 'sobre', label: 'Sobre nós', sectionId: 'sobre-nos' },
  { id: 'contato', label: 'Contato', sectionId: 'contato' },
];

export const Navbar: React.FC<NavbarProps> = ({ currentRoute, settings, onNavigate }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (item: (typeof NAV_ITEMS)[number]) => {
    setMobileOpen(false);
    onNavigate(item.id, item.sectionId);
  };

  return (
    <header className="sticky top-0 z-40 h-16 bg-white/95 backdrop-blur-sm border-b border-[#E4DDD8]">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand Wordmark + Original Emblem (single line, no broker name) */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            setMobileOpen(false);
            onNavigate('home');
          }}
          className="flex items-center gap-3 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6A1424] rounded-sm"
          aria-label={`${settings.brandName} — Página inicial`}
        >
          <img
            src={settings.logoUrl}
            alt=""
            width={38}
            height={38}
            className="w-9 h-9 object-contain shrink-0 rounded-full"
          />
          <span className="font-display text-xl font-bold tracking-tight text-[#3F1C20] whitespace-nowrap">
            {settings.brandName}
          </span>
        </a>

        {/* Zone 2: Primary Text Navigation Links */}
        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-6 lg:gap-8"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = currentRoute === item.id;
            return (
              <a
                key={item.id}
                href={item.id === 'home' ? '/' : `/${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6A1424] rounded-sm ${
                  isActive
                    ? 'text-[#6A1424] font-semibold'
                    : 'text-[#3F1C20]/80 hover:text-[#6A1424]'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#6A1424] transition-opacity duration-150 ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="/contato"
            onClick={(e) => {
              e.preventDefault();
              setMobileOpen(false);
              onNavigate('contato', 'contato');
            }}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-[#6A1424] hover:bg-[#520D1A] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6A1424]"
          >
            Fale Conosco
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? 'Fechar menu de navegação' : 'Abrir menu de navegação'}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-md text-[#3F1C20] hover:bg-[#F1ECE8] transition-colors focus-visible:outline-2 focus-visible:outline-[#6A1424]"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="md:hidden fixed inset-x-0 top-16 bg-white border-b border-[#E4DDD8] shadow-lg z-30"
        >
          <nav aria-label="Menu móvel" className="px-4 py-4 flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = currentRoute === item.id;
              return (
                <a
                  key={item.id}
                  href={item.id === 'home' ? '/' : `/${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(item);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`min-h-[44px] px-3 flex items-center justify-between rounded-md text-base font-medium transition-colors ${
                    isActive
                      ? 'bg-[#F7F5F2] text-[#6A1424] font-semibold'
                      : 'text-[#3F1C20] hover:bg-[#F7F5F2]'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="w-1.5 h-1.5 bg-[#6A1424] rounded-full" aria-hidden="true" />
                  )}
                </a>
              );
            })}
            <div className="pt-3 mt-2 border-t border-[#E4DDD8]">
              <a
                href={buildWhatsAppUrl(
                  'Olá, gostaria de atendimento.',
                  settings.whatsappNumber,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] w-full flex items-center justify-center px-4 py-2.5 text-sm font-semibold text-white bg-[#6A1424] hover:bg-[#520D1A] rounded-md transition-colors"
              >
                Atendimento via WhatsApp
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};
