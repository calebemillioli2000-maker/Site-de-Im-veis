import React, { useEffect, useState } from 'react';
import { signOut, User } from 'firebase/auth';
import {
  BarChart3,
  Building2,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Settings,
  X,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import {
  ensureLaunchedCatalogAdmin,
  subscribeAllPropertiesAdmin,
  subscribeAuditLogsAdmin,
  subscribeContactsAdmin,
} from '../services/firestoreService';
import {
  AuditLogEntry,
  ContactMessage,
  Property,
  PropertyPurpose,
  SiteSettings,
} from '../types/property';
import { formatPropertyPrice } from '../utils/formatters';
import { AdminContactsManager } from './AdminContactsManager';
import { AdminPropertiesManager } from './AdminPropertiesManager';
import { AdminReportsView } from './AdminReportsView';
import { AdminSettingsManager } from './AdminSettingsManager';

export type AdminTab = 'overview' | 'properties' | 'contacts' | 'reports' | 'settings';

interface AdminDashboardLayoutProps {
  user: User;
  settings: SiteSettings;
  onExitToPublicSite: () => void;
  onViewPublicProperty: (property: Property) => void;
}

export const AdminDashboardLayout: React.FC<AdminDashboardLayoutProps> = ({
  user,
  settings,
  onExitToPublicSite,
  onViewPublicProperty,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [purposeShortcut, setPurposeShortcut] = useState<PropertyPurpose | 'all'>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [properties, setProperties] = useState<Property[]>([]);
  const [contacts, setContacts] = useState<ContactMessage[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  useEffect(() => {
    const unsubProps = subscribeAllPropertiesAdmin(
      (list) => {
        setProperties(list);
        setLoadingData(false);
      },
      (err) => {
        setDataError(err.message);
        setLoadingData(false);
      },
    );
    const unsubContacts = subscribeContactsAdmin(
      (list) => setContacts(list),
      (err) => setDataError(err.message),
    );
    const unsubLogs = subscribeAuditLogsAdmin((list) => setAuditLogs(list));

    return () => {
      unsubProps();
      unsubContacts();
      unsubLogs();
    };
  }, []);

  useEffect(() => {
    if (loadingData) return;
    void ensureLaunchedCatalogAdmin(user, properties, settings).catch((err) => {
      setDataError(err instanceof Error ? err.message : String(err));
    });
  }, [loadingData, properties, settings, user]);

  const handleLogout = async () => {
    await signOut(auth);
  };

  const openPropertiesTab = (purpose: PropertyPurpose | 'all' = 'all') => {
    setPurposeShortcut(purpose);
    setActiveTab('properties');
    setMobileMenuOpen(false);
  };

  // Real calculated indicators
  const stats = {
    total: properties.length,
    saleAvailable: properties.filter(
      (p) => p.purpose === 'venda' && p.status === 'disponivel',
    ).length,
    rentAvailable: properties.filter(
      (p) => p.purpose === 'aluguel' && p.status === 'disponivel',
    ).length,
    sold: properties.filter((p) => p.status === 'vendido').length,
    rented: properties.filter((p) => p.status === 'alugado').length,
    inactive: properties.filter(
      (p) => p.status === 'inativo' || p.publishedStatus !== 'publicado',
    ).length,
    newContacts: contacts.filter((c) => c.status === 'novo').length,
  };

  const navItems: { id: AdminTab; label: string; icon: React.ElementType; badge?: number }[] = [
    { id: 'overview', label: 'Visão geral', icon: LayoutDashboard },
    { id: 'properties', label: 'Gerenciar imóveis', icon: Building2 },
    {
      id: 'contacts',
      label: 'Contatos recebidos',
      icon: MessageSquare,
      badge: stats.newContacts,
    },
    { id: 'reports', label: 'Relatórios', icon: BarChart3 },
    { id: 'settings', label: 'Configurações do site', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#F7F5F2] text-[#3F1C20] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#3F1C20] text-[#F7F5F2]">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-white/15">
          <img
            src={settings.logoUrl}
            alt=""
            className="w-9 h-9 object-contain rounded-full bg-white/10"
          />
          <div className="min-w-0">
            <p className="font-display text-base font-bold text-white truncate">
              Millioli Imóveis Admin
            </p>
          </div>
        </div>

        <nav aria-label="Menu administrativo" className="flex-1 px-3 py-5 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'properties') setPurposeShortcut('all');
                  setActiveTab(item.id);
                }}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-md flex items-center justify-between text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#6A1424] text-white font-semibold'
                    : 'text-[#F7F5F2]/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="px-2 py-0.5 text-[11px] font-bold bg-white text-[#6A1424] rounded tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/15 space-y-2.5">
          <div className="text-xs text-[#F7F5F2]/75 truncate">{user.email}</div>
          <button
            type="button"
            onClick={onExitToPublicSite}
            className="w-full min-h-[40px] px-3 py-2 rounded-md text-xs font-semibold bg-white/10 hover:bg-white/20 text-white flex items-center justify-center gap-2"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ver site público</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-[40px] px-3 py-2 rounded-md text-xs font-semibold bg-transparent hover:bg-[#941529]/40 border border-white/20 text-white flex items-center justify-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sair do painel</span>
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 h-16 bg-[#3F1C20] text-white px-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={settings.logoUrl}
            alt=""
            className="w-8 h-8 object-contain rounded-full shrink-0"
          />
          <span className="font-display text-base font-bold truncate">
            Millioli Imóveis Admin
          </span>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
          className="w-11 h-11 flex items-center justify-center rounded-md hover:bg-white/10"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </header>

      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-x-0 top-16 z-30 bg-[#3F1C20] text-white border-t border-white/15 p-4 space-y-2 shadow-xl">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'properties') setPurposeShortcut('all');
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-md flex items-center justify-between text-sm font-medium ${
                  isActive ? 'bg-[#6A1424] text-white' : 'text-white/85 hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="px-2 py-0.5 text-[11px] font-bold bg-white text-[#6A1424] rounded tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
          <div className="pt-3 border-t border-white/15 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onExitToPublicSite}
              className="min-h-[42px] px-3 text-xs font-semibold bg-white/10 rounded-md"
            >
              Site público
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[42px] px-3 text-xs font-semibold border border-white/25 rounded-md"
            >
              Sair
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64">
        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-8">
          {dataError && (
            <div className="p-4 bg-[#941529]/10 border border-[#941529]/30 rounded-lg text-sm text-[#520D1A]">
              Erro ao carregar dados do banco: {dataError}
            </div>
          )}

          {loadingData ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-24 bg-white border border-[#E4DDD8] rounded-lg animate-pulse"
                />
              ))}
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <div className="space-y-8">
                  {/* Overview Header & Quick Shortcuts */}
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3F1C20]">
                        Visão geral da imobiliária
                      </h1>
                      <p className="text-sm text-[#6E5451]">
                        Resumo em tempo real dos imóveis cadastrados e atendimentos recebidos.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => openPropertiesTab('all')}
                        className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#6A1424] hover:bg-[#520D1A] rounded-md"
                      >
                        <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Cadastrar imóvel</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openPropertiesTab('venda')}
                        className="min-h-[44px] px-4 py-2 text-sm font-semibold text-[#3F1C20] bg-white border border-[#E4DDD8] hover:bg-[#F1ECE8] rounded-md"
                      >
                        Imóveis de venda
                      </button>
                      <button
                        type="button"
                        onClick={() => openPropertiesTab('aluguel')}
                        className="min-h-[44px] px-4 py-2 text-sm font-semibold text-[#3F1C20] bg-white border border-[#E4DDD8] hover:bg-[#F1ECE8] rounded-md"
                      >
                        Imóveis de locação
                      </button>
                    </div>
                  </div>

                  {/* 7 Required Indicator Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-4">
                    <div className="bg-white border border-[#E4DDD8] rounded-lg p-4">
                      <p className="text-xs text-[#6E5451]">Total cadastrados</p>
                      <p className="text-2xl font-bold text-[#3F1C20] tabular-nums mt-1">
                        {stats.total}
                      </p>
                    </div>
                    <div className="bg-white border border-[#E4DDD8] rounded-lg p-4">
                      <p className="text-xs text-[#6E5451]">Disponíveis venda</p>
                      <p className="text-2xl font-bold text-[#6A1424] tabular-nums mt-1">
                        {stats.saleAvailable}
                      </p>
                    </div>
                    <div className="bg-white border border-[#E4DDD8] rounded-lg p-4">
                      <p className="text-xs text-[#6E5451]">Disponíveis aluguel</p>
                      <p className="text-2xl font-bold text-[#6A1424] tabular-nums mt-1">
                        {stats.rentAvailable}
                      </p>
                    </div>
                    <div className="bg-white border border-[#E4DDD8] rounded-lg p-4">
                      <p className="text-xs text-[#6E5451]">Imóveis vendidos</p>
                      <p className="text-2xl font-bold text-[#3F1C20] tabular-nums mt-1">
                        {stats.sold}
                      </p>
                    </div>
                    <div className="bg-white border border-[#E4DDD8] rounded-lg p-4">
                      <p className="text-xs text-[#6E5451]">Imóveis alugados</p>
                      <p className="text-2xl font-bold text-[#3F1C20] tabular-nums mt-1">
                        {stats.rented}
                      </p>
                    </div>
                    <div className="bg-white border border-[#E4DDD8] rounded-lg p-4">
                      <p className="text-xs text-[#6E5451]">Inativos / rascunhos</p>
                      <p className="text-2xl font-bold text-[#6E5451] tabular-nums mt-1">
                        {stats.inactive}
                      </p>
                    </div>
                    <div className="bg-white border border-[#6A1424]/30 rounded-lg p-4 col-span-2 sm:col-span-1">
                      <p className="text-xs text-[#6A1424] font-semibold">Novos contatos</p>
                      <p className="text-2xl font-bold text-[#6A1424] tabular-nums mt-1">
                        {stats.newContacts}
                      </p>
                    </div>
                  </div>

                  {/* Recent Properties & Recent Contacts */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-white border border-[#E4DDD8] rounded-lg p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="font-display text-lg font-bold text-[#3F1C20]">
                          Imóveis cadastrados recentemente
                        </h2>
                        <button
                          type="button"
                          onClick={() => openPropertiesTab('all')}
                          className="text-xs font-semibold text-[#6A1424] hover:underline"
                        >
                          Ver todos
                        </button>
                      </div>

                      {properties.length === 0 ? (
                        <p className="text-sm text-[#6E5451]">
                          Nenhum imóvel cadastrado ainda. Acesse &ldquo;Gerenciar imóveis&rdquo;
                          para cadastrar o primeiro anúncio.
                        </p>
                      ) : (
                        <ul className="divide-y divide-[#E4DDD8]">
                          {properties.slice(0, 5).map((p) => (
                            <li
                              key={p.id}
                              className="py-3 flex items-center justify-between gap-3 text-sm"
                            >
                              <div className="min-w-0">
                                <p className="font-semibold text-[#3F1C20] truncate">
                                  {p.title}
                                </p>
                                <p className="text-xs text-[#6E5451] tabular-nums">
                                  {p.code} · {p.purpose === 'venda' ? 'Venda' : 'Aluguel'} ·{' '}
                                  {p.neighborhood}, {p.city}
                                </p>
                              </div>
                              <span className="font-bold text-[#6A1424] tabular-nums whitespace-nowrap">
                                {formatPropertyPrice(p.price, p.purpose)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="bg-white border border-[#E4DDD8] rounded-lg p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="font-display text-lg font-bold text-[#3F1C20]">
                          Últimos contatos recebidos
                        </h2>
                        <button
                          type="button"
                          onClick={() => setActiveTab('contacts')}
                          className="text-xs font-semibold text-[#6A1424] hover:underline"
                        >
                          Gerenciar contatos
                        </button>
                      </div>

                      {contacts.length === 0 ? (
                        <p className="text-sm text-[#6E5451]">
                          Nenhum contato recebido pelo site até o momento.
                        </p>
                      ) : (
                        <ul className="divide-y divide-[#E4DDD8]">
                          {contacts.slice(0, 5).map((c) => (
                            <li
                              key={c.id}
                              className="py-3 flex items-center justify-between gap-3 text-sm"
                            >
                              <div className="min-w-0">
                                <p className="font-semibold text-[#3F1C20] truncate">{c.name}</p>
                                <p className="text-xs text-[#6E5451] truncate">
                                  {c.contactDate} {c.contactTime} · {c.subject}
                                </p>
                              </div>
                              <span className="text-xs font-semibold text-[#6A1424] whitespace-nowrap">
                                {c.status === 'novo'
                                  ? 'Novo'
                                  : c.status === 'concluido'
                                    ? 'Concluído'
                                    : 'Em andamento'}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  {/* Audit Trail */}
                  {auditLogs.length > 0 && (
                    <div className="bg-white border border-[#E4DDD8] rounded-lg p-6 space-y-3">
                      <h2 className="font-display text-lg font-bold text-[#3F1C20]">
                        Registro recente de atividades administrativas
                      </h2>
                      <ul className="divide-y divide-[#E4DDD8] text-xs">
                        {auditLogs.slice(0, 6).map((log) => (
                          <li
                            key={log.id}
                            className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                          >
                            <span className="text-[#3F1C20]">{log.summary}</span>
                            <span className="text-[#6E5451] tabular-nums">
                              {log.actorEmail} ·{' '}
                              {new Intl.DateTimeFormat('pt-BR', {
                                dateStyle: 'short',
                                timeStyle: 'short',
                              }).format(new Date(log.createdAt))}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'properties' && (
                <AdminPropertiesManager
                  key={purposeShortcut}
                  properties={properties}
                  user={user}
                  initialPurposeFilter={purposeShortcut}
                  onViewPublicProperty={onViewPublicProperty}
                />
              )}

              {activeTab === 'contacts' && (
                <AdminContactsManager
                  contacts={contacts}
                  user={user}
                  whatsappNumber={settings.whatsappNumber}
                />
              )}

              {activeTab === 'reports' && (
                <AdminReportsView properties={properties} contacts={contacts} />
              )}

              {activeTab === 'settings' && (
                <AdminSettingsManager settings={settings} user={user} />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
