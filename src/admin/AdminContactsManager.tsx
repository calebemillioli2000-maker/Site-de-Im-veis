import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  Calendar,
  Clock,
  Mail,
  MessageCircle,
  Phone,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import { deleteContactAdmin, updateContactAdmin } from '../services/firestoreService';
import { ContactMessage, ContactStatus } from '../types/property';
import { buildWhatsAppUrl } from '../utils/formatters';

interface AdminContactsManagerProps {
  contacts: ContactMessage[];
  user: User;
  whatsappNumber: string;
}

const CONTACT_STATUS_LABELS: Record<ContactStatus, string> = {
  novo: 'Novo contato',
  em_atendimento: 'Em atendimento',
  aguardando_retorno: 'Aguardando retorno',
  concluido: 'Concluído',
};

export const AdminContactsManager: React.FC<AdminContactsManagerProps> = ({
  contacts,
  user,
  whatsappNumber,
}) => {
  const [statusFilter, setStatusFilter] = useState<ContactStatus | 'all'>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | '7d' | '30d'>('all');
  const [searchText, setSearchText] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(contacts[0]?.id ?? null);
  const [draftStatus, setDraftStatus] = useState<ContactStatus>('novo');
  const [draftNotes, setDraftNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<ContactMessage | null>(null);

  const filtered = useMemo(() => {
    const now = Date.now();
    const q = searchText.trim().toLowerCase();

    return contacts.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (dateFilter !== 'all') {
        const ts = new Date(c.createdAt).getTime();
        const diffDays = (now - ts) / (1000 * 60 * 60 * 24);
        if (dateFilter === 'today' && diffDays > 1) return false;
        if (dateFilter === '7d' && diffDays > 7) return false;
        if (dateFilter === '30d' && diffDays > 30) return false;
      }
      if (q) {
        const hay = `${c.name} ${c.email} ${c.phone} ${c.subject} ${c.propertyCode ?? ''} ${c.propertyTitle ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [contacts, statusFilter, dateFilter, searchText]);

  const selectedContact =
    filtered.find((c) => c.id === selectedId) ?? filtered[0] ?? null;

  const selectContact = (c: ContactMessage) => {
    setSelectedId(c.id);
    setDraftStatus(c.status);
    setDraftNotes(c.internalNotes);
    setFeedback(null);
    setErrorMsg(null);
  };

  useEffect(() => {
    if (!selectedContact) return;
    setSelectedId(selectedContact.id);
    setDraftStatus(selectedContact.status);
    setDraftNotes(selectedContact.internalNotes);
    setErrorMsg(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedContact?.id]);

  const handleSave = async () => {
    if (!selectedContact) return;
    setSaving(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      await updateContactAdmin(
        selectedContact.id,
        { status: draftStatus, internalNotes: draftNotes },
        user,
      );
      setFeedback('Atendimento atualizado com sucesso no Firestore.');
    } catch {
      setErrorMsg('Não foi possível salvar a atualização do contato. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      const targetId = confirmDelete.id;
      await deleteContactAdmin(targetId, user);
      setConfirmDelete(null);
      if (selectedId === targetId) setSelectedId(null);
    } catch {
      setErrorMsg('Não foi possível excluir o contato.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#3F1C20]">
          Contatos recebidos
        </h1>
        <p className="text-sm text-[#6E5451]">
          Solicitações registradas diretamente no Firestore em tempo real. Atualize o status do
          atendimento, registre observações internas ou responda pelo WhatsApp.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E4DDD8] rounded-lg p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#6E5451] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Buscar por nome, e-mail, assunto ou imóvel..."
            className="w-full min-h-[42px] pl-9 pr-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ContactStatus | 'all')}
          aria-label="Filtrar contatos por situação"
          className="min-h-[42px] px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
        >
          <option value="all">Todas as situações</option>
          {Object.entries(CONTACT_STATUS_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>

        <select
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value as typeof dateFilter)}
          aria-label="Filtrar contatos por data"
          className="min-h-[42px] px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
        >
          <option value="all">Qualquer data</option>
          <option value="today">Últimas 24 horas</option>
          <option value="7d">Últimos 7 dias</option>
          <option value="30d">Últimos 30 dias</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E4DDD8] rounded-lg p-10 text-center space-y-2">
          <p className="font-display text-lg font-bold text-[#3F1C20]">
            Nenhum contato encontrado
          </p>
          <p className="text-sm text-[#6E5451]">
            As mensagens enviadas pelo formulário do site aparecerão aqui automaticamente.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Contact List */}
          <div className="lg:col-span-5 bg-white border border-[#E4DDD8] rounded-lg divide-y divide-[#E4DDD8] max-h-[640px] overflow-y-auto">
            {filtered.map((contact) => {
              const isSelected = selectedContact?.id === contact.id;
              return (
                <button
                  key={contact.id}
                  type="button"
                  onClick={() => selectContact(contact)}
                  className={`w-full text-left p-4 transition-colors space-y-1.5 ${
                    isSelected ? 'bg-[#F7F5F2]' : 'hover:bg-[#F7F5F2]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-[#3F1C20] truncate">
                      {contact.name}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded shrink-0 ${
                        contact.status === 'novo'
                          ? 'bg-[#6A1424] text-white'
                          : contact.status === 'concluido'
                            ? 'bg-[#E4DDD8] text-[#3F1C20]'
                            : 'bg-[#F1ECE8] text-[#6A1424]'
                      }`}
                    >
                      {CONTACT_STATUS_LABELS[contact.status]}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-[#3F1C20]/80 truncate">
                    {contact.subject}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-[#6E5451] tabular-nums">
                    <span>
                      {contact.contactDate} · {contact.contactTime}
                    </span>
                    {contact.propertyCode && <span>Cód. {contact.propertyCode}</span>}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Contact Detail & Internal Notes */}
          {selectedContact && (
            <div className="lg:col-span-7 bg-white border border-[#E4DDD8] rounded-lg p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E4DDD8]">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#6E5451] tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#6A1424]" aria-hidden="true" />
                      <span>Data: {selectedContact.contactDate}</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#6A1424]" aria-hidden="true" />
                      <span>Horário: {selectedContact.contactTime}</span>
                    </span>
                  </div>
                  <h2 className="font-display text-xl font-bold text-[#3F1C20]">
                    {selectedContact.name}
                  </h2>
                  <p className="text-sm font-medium text-[#6A1424]">
                    {selectedContact.subject}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={buildWhatsAppUrl(
                      `Olá ${selectedContact.name}, recebemos sua mensagem na Millioli Imóveis sobre "${selectedContact.subject}".`,
                      selectedContact.phone.replace(/\D/g, '').length >= 10
                        ? `55${selectedContact.phone.replace(/\D/g, '')}`
                        : whatsappNumber,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#6A1424] hover:bg-[#520D1A] rounded-md"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Abrir no WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(selectedContact)}
                    title="Excluir contato"
                    className="min-h-[40px] px-3 py-2 rounded-md text-[#941529] hover:bg-[#941529]/10"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Contact Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2 text-[#3F1C20]">
                  <Phone className="w-4 h-4 text-[#6A1424] shrink-0" aria-hidden="true" />
                  <span className="tabular-nums">{selectedContact.phone}</span>
                </div>
                <div className="flex items-center gap-2 text-[#3F1C20] min-w-0">
                  <Mail className="w-4 h-4 text-[#6A1424] shrink-0" aria-hidden="true" />
                  <a
                    href={`mailto:${selectedContact.email}`}
                    className="truncate hover:underline"
                  >
                    {selectedContact.email}
                  </a>
                </div>
              </div>

              <div className="p-3 bg-[#F7F5F2] border border-[#E4DDD8] rounded-md text-xs text-[#3F1C20] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <strong>Imóvel relacionado:</strong>{' '}
                  {selectedContact.propertyTitle
                    ? `${selectedContact.propertyCode ? `${selectedContact.propertyCode} — ` : ''}${selectedContact.propertyTitle}`
                    : 'Atendimento geral (sem imóvel vinculado)'}
                </div>
                <span className="text-[11px] text-[#6E5451]">
                  {selectedContact.emailNotified || selectedContact.notificationStatus === 'sent'
                    ? 'Alerta por e-mail enviado'
                    : 'Salvo no Firestore (alerta por e-mail opcional via Cloud Functions)'}
                </span>
              </div>

              {/* Full Message */}
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#6E5451]">Mensagem enviada</p>
                <div className="p-4 bg-[#F7F5F2] border border-[#E4DDD8] rounded-md text-sm text-[#3F1C20] whitespace-pre-wrap leading-relaxed">
                  {selectedContact.message}
                </div>
              </div>

              {/* Status & Private Internal Notes */}
              <div className="pt-4 border-t border-[#E4DDD8] space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                      Situação do atendimento
                    </label>
                    <select
                      value={draftStatus}
                      onChange={(e) => setDraftStatus(e.target.value as ContactStatus)}
                      className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
                    >
                      {Object.entries(CONTACT_STATUS_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                    Observações internas (uso exclusivo do painel, nunca exibidas no site)
                  </label>
                  <textarea
                    rows={3}
                    value={draftNotes}
                    onChange={(e) => setDraftNotes(e.target.value)}
                    placeholder="Registre retornos, agendamentos de visita ou detalhes do atendimento..."
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
                  />
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 p-3 rounded-md bg-[#941529]/10 border border-[#941529]/30 text-xs text-[#520D1A]"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {feedback && (
                  <p className="text-xs font-semibold text-[#6A1424]">{feedback}</p>
                )}

                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#6A1424] hover:bg-[#520D1A] disabled:opacity-60 rounded-md"
                >
                  <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{saving ? 'Salvando...' : 'Salvar atendimento'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#E4DDD8] rounded-lg max-w-md w-full p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#3F1C20]">
              Excluir registro de contato
            </h3>
            <p className="text-sm text-[#6E5451]">
              Deseja remover a mensagem de <strong>{confirmDelete.name}</strong>? Esta ação é
              permanente.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                disabled={deleting}
                className="min-h-[40px] px-4 py-2 text-sm font-semibold bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="min-h-[40px] px-4 py-2 text-sm font-semibold text-white bg-[#941529] disabled:opacity-60 rounded-md"
              >
                {deleting ? 'Excluindo...' : 'Excluir'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
