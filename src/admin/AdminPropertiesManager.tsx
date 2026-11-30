import React, { useMemo, useState } from 'react';
import {
  Copy,
  Edit3,
  ExternalLink,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  createPropertyAdmin,
  deletePropertyAdmin,
  duplicatePropertyAdmin,
  updatePropertyAdmin,
} from '../services/firestoreService';
import {
  Property,
  PropertyCreateInput,
  PropertyPurpose,
  PropertyStatus,
  PropertyType,
  PublishedStatus,
} from '../types/property';
import { formatPropertyPrice } from '../utils/formatters';
import { AdminPropertyForm } from './AdminPropertyForm';

interface AdminPropertiesManagerProps {
  properties: Property[];
  user: User;
  initialPurposeFilter?: PropertyPurpose | 'all';
  onViewPublicProperty: (property: Property) => void;
}

const STATUS_LABELS: Record<PropertyStatus, string> = {
  disponivel: 'Disponível',
  reservado: 'Reservado',
  vendido: 'Vendido',
  alugado: 'Alugado',
  inativo: 'Inativo',
};

const PUB_LABELS: Record<PublishedStatus, string> = {
  publicado: 'Publicado',
  rascunho: 'Rascunho',
  inativo: 'Inativo',
};

export const AdminPropertiesManager: React.FC<AdminPropertiesManagerProps> = ({
  properties,
  user,
  initialPurposeFilter = 'all',
  onViewPublicProperty,
}) => {
  const [editingProperty, setEditingProperty] = useState<Property | null | undefined>(undefined);
  const [searchText, setSearchText] = useState('');
  const [purposeFilter, setPurposeFilter] = useState<PropertyPurpose | 'all'>(
    initialPurposeFilter,
  );
  const [typeFilter, setTypeFilter] = useState<PropertyType | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<PropertyStatus | 'all'>('all');
  const [priceBracket, setPriceBracket] = useState<'all' | 'up_500k' | '500k_1m' | 'above_1m'>(
    'all',
  );
  const [sortBy, setSortBy] = useState<'updated' | 'price_asc' | 'price_desc' | 'status'>(
    'updated',
  );
  const [confirmDelete, setConfirmDelete] = useState<Property | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const list = properties.filter((p) => {
      if (purposeFilter !== 'all' && p.purpose !== purposeFilter) return false;
      if (typeFilter !== 'all' && p.type !== typeFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (priceBracket === 'up_500k' && p.price > 500000) return false;
      if (priceBracket === '500k_1m' && (p.price <= 500000 || p.price > 1000000)) return false;
      if (priceBracket === 'above_1m' && p.price <= 1000000) return false;
      if (q) {
        const hay = `${p.code} ${p.title} ${p.city} ${p.neighborhood} ${p.type}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'status') return a.status.localeCompare(b.status, 'pt-BR');
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [properties, searchText, purposeFilter, typeFilter, statusFilter, priceBracket, sortBy]);

  const handleSave = async (input: PropertyCreateInput, existing?: Property | null) => {
    if (existing) {
      await updatePropertyAdmin(existing.id, input, existing, user);
      setFeedback(`Imóvel ${input.code} atualizado com sucesso.`);
    } else {
      await createPropertyAdmin(input, user);
      setFeedback(`Imóvel ${input.code} cadastrado com sucesso.`);
    }
    setEditingProperty(undefined);
  };

  const handleQuickStatusChange = async (property: Property, nextStatus: PropertyStatus) => {
    setBusyId(property.id);
    try {
      await updatePropertyAdmin(property.id, { ...property, status: nextStatus }, property, user);
      setFeedback(`Status do imóvel ${property.code} alterado para ${STATUS_LABELS[nextStatus]}.`);
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickPublishChange = async (
    property: Property,
    nextPub: PublishedStatus,
  ) => {
    setBusyId(property.id);
    try {
      await updatePropertyAdmin(
        property.id,
        { ...property, publishedStatus: nextPub },
        property,
        user,
      );
      setFeedback(`Publicação do imóvel ${property.code} atualizada para ${PUB_LABELS[nextPub]}.`);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleFeatured = async (property: Property) => {
    setBusyId(property.id);
    try {
      await updatePropertyAdmin(
        property.id,
        { ...property, featured: !property.featured },
        property,
        user,
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDuplicate = async (property: Property) => {
    setBusyId(property.id);
    try {
      await duplicatePropertyAdmin(property, properties, user);
      setFeedback(`Cópia do imóvel ${property.code} criada como rascunho.`);
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteConfirmed = async () => {
    if (!confirmDelete) return;
    setBusyId(confirmDelete.id);
    try {
      await deletePropertyAdmin(confirmDelete, user);
      setFeedback(`Imóvel ${confirmDelete.code} excluído.`);
      setConfirmDelete(null);
    } finally {
      setBusyId(null);
    }
  };

  if (editingProperty !== undefined) {
    return (
      <AdminPropertyForm
        initialProperty={editingProperty}
        allProperties={properties}
        onSave={handleSave}
        onCancel={() => setEditingProperty(undefined)}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#3F1C20]">Gerenciar imóveis</h1>
          <p className="text-sm text-[#6E5451]">
            Cadastre, edite, publique ou atualize a disponibilidade dos imóveis no site.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setEditingProperty(null)}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#6A1424] hover:bg-[#520D1A] rounded-md transition-colors"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Novo imóvel</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className="px-4 py-3 bg-white border border-[#6A1424]/30 rounded-md text-sm text-[#3F1C20] flex items-center justify-between gap-4"
        >
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold text-[#6A1424]"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Admin Search & Filters */}
      <div className="bg-white border border-[#E4DDD8] rounded-lg p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 relative">
            <Search
              className="w-4 h-4 text-[#6E5451] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Buscar por código, título, cidade ou bairro..."
              className="w-full min-h-[42px] pl-9 pr-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
            />
          </div>

          <select
            value={purposeFilter}
            onChange={(e) => setPurposeFilter(e.target.value as PropertyPurpose | 'all')}
            aria-label="Filtrar por finalidade"
            className="min-h-[42px] px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
          >
            <option value="all">Todas finalidades</option>
            <option value="venda">Venda</option>
            <option value="aluguel">Aluguel tradicional</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as PropertyType | 'all')}
            aria-label="Filtrar por tipo"
            className="min-h-[42px] px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
          >
            <option value="all">Todos os tipos</option>
            <option value="Casa">Casa</option>
            <option value="Apartamento">Apartamento</option>
            <option value="Terreno">Terreno</option>
            <option value="Sala Comercial">Sala Comercial</option>
            <option value="Loja">Loja</option>
            <option value="Galpão">Galpão</option>
            <option value="Outros">Outros</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as PropertyStatus | 'all')}
            aria-label="Filtrar por status"
            className="min-h-[42px] px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
          >
            <option value="all">Todos os status</option>
            <option value="disponivel">Disponível</option>
            <option value="reservado">Reservado</option>
            <option value="vendido">Vendido</option>
            <option value="alugado">Alugado</option>
            <option value="inativo">Inativo</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Ordenar imóveis"
            className="min-h-[42px] px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
          >
            <option value="updated">Mais recentes</option>
            <option value="price_asc">Menor preço</option>
            <option value="price_desc">Maior preço</option>
            <option value="status">Situação</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E5451]">
          <span className="tabular-nums">
            Exibindo {filtered.length} de {properties.length} imóveis cadastrados
          </span>
          <div className="flex items-center gap-2">
            <span>Faixa de preço:</span>
            <select
              value={priceBracket}
              onChange={(e) => setPriceBracket(e.target.value as typeof priceBracket)}
              className="px-2 py-1 bg-[#F7F5F2] border border-[#E4DDD8] rounded text-xs text-[#3F1C20]"
            >
              <option value="all">Qualquer</option>
              <option value="up_500k">Até R$ 500 mil</option>
              <option value="500k_1m">R$ 500 mil – R$ 1 mi</option>
              <option value="above_1m">Acima de R$ 1 mi</option>
            </select>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E4DDD8] rounded-lg p-10 text-center space-y-3">
          <p className="font-display text-lg font-bold text-[#3F1C20]">
            Nenhum imóvel encontrado
          </p>
          <p className="text-sm text-[#6E5451]">
            Cadastre um novo imóvel ou ajuste os filtros de busca acima.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden lg:block bg-white border border-[#E4DDD8] rounded-lg overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F7F5F2] border-b border-[#E4DDD8] text-xs font-semibold text-[#6E5451]">
                  <th className="py-3 px-4">Imóvel</th>
                  <th className="py-3 px-3">Finalidade / Tipo</th>
                  <th className="py-3 px-3">Valor</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Publicação</th>
                  <th className="py-3 px-3 text-center">Destaque</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DDD8] text-sm">
                {filtered.map((p) => {
                  const thumb = p.photos[0];
                  const canPreviewPublic =
                    p.publishedStatus === 'publicado' && p.status === 'disponivel';
                  return (
                    <tr key={p.id} className="hover:bg-[#F7F5F2]/60">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-14 h-11 rounded bg-[#F1ECE8] overflow-hidden shrink-0 border border-[#E4DDD8]">
                            {thumb && thumb.kind !== 'lot_blueprint' ? (
                              <img
                                src={thumb.url}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[10px] text-[#6E5451]">
                                {p.type}
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#3F1C20] truncate max-w-[260px]">
                              {p.title}
                            </p>
                            <p className="text-xs text-[#6E5451] tabular-nums">
                              {p.code} · {p.neighborhood}, {p.city}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 text-xs">
                        <span className="font-semibold text-[#3F1C20] block">
                          {p.purpose === 'venda' ? 'Venda' : 'Aluguel'}
                        </span>
                        <span className="text-[#6E5451]">{p.type}</span>
                      </td>

                      <td className="py-3 px-3 font-semibold text-[#6A1424] tabular-nums whitespace-nowrap">
                        {formatPropertyPrice(p.price, p.purpose)}
                      </td>

                      <td className="py-3 px-3">
                        <select
                          value={p.status}
                          disabled={busyId === p.id}
                          onChange={(e) =>
                            void handleQuickStatusChange(p, e.target.value as PropertyStatus)
                          }
                          aria-label={`Alterar status de ${p.title}`}
                          className="px-2 py-1 text-xs font-medium bg-[#F7F5F2] border border-[#E4DDD8] rounded text-[#3F1C20]"
                        >
                          {Object.entries(STATUS_LABELS).map(([k, label]) => (
                            <option key={k} value={k}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-3 px-3">
                        <select
                          value={p.publishedStatus}
                          disabled={busyId === p.id}
                          onChange={(e) =>
                            void handleQuickPublishChange(p, e.target.value as PublishedStatus)
                          }
                          aria-label={`Alterar publicação de ${p.title}`}
                          className="px-2 py-1 text-xs font-medium bg-[#F7F5F2] border border-[#E4DDD8] rounded text-[#3F1C20]"
                        >
                          {Object.entries(PUB_LABELS).map(([k, label]) => (
                            <option key={k} value={k}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => void handleToggleFeatured(p)}
                          disabled={busyId === p.id}
                          title={p.featured ? 'Remover dos destaques' : 'Destacar na página inicial'}
                          className={`p-1.5 rounded transition-colors ${
                            p.featured
                              ? 'text-[#6A1424] bg-[#6A1424]/10'
                              : 'text-[#6E5451]/50 hover:text-[#6A1424]'
                          }`}
                        >
                          <Star
                            className="w-4 h-4"
                            fill={p.featured ? 'currentColor' : 'none'}
                            aria-hidden="true"
                          />
                        </button>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          {canPreviewPublic && (
                            <button
                              type="button"
                              onClick={() => onViewPublicProperty(p)}
                              title="Ver no site público"
                              className="p-2 rounded hover:bg-[#F7F5F2] text-[#6E5451] hover:text-[#3F1C20]"
                            >
                              <ExternalLink className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setEditingProperty(p)}
                            title="Editar imóvel"
                            className="p-2 rounded hover:bg-[#F7F5F2] text-[#3F1C20]"
                          >
                            <Edit3 className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDuplicate(p)}
                            disabled={busyId === p.id}
                            title="Duplicar imóvel"
                            className="p-2 rounded hover:bg-[#F7F5F2] text-[#3F1C20]"
                          >
                            <Copy className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(p)}
                            title="Excluir imóvel"
                            className="p-2 rounded hover:bg-[#941529]/10 text-[#941529]"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="lg:hidden space-y-3">
            {filtered.map((p) => (
              <div
                key={p.id}
                className="bg-white border border-[#E4DDD8] rounded-lg p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-[#6E5451] tabular-nums">
                      {p.code} · {p.purpose === 'venda' ? 'Venda' : 'Aluguel'} · {p.type}
                    </p>
                    <h3 className="font-semibold text-[#3F1C20] line-clamp-2">{p.title}</h3>
                    <p className="text-sm font-bold text-[#6A1424] tabular-nums mt-1">
                      {formatPropertyPrice(p.price, p.purpose)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleToggleFeatured(p)}
                    aria-label="Alternar destaque"
                    className={`p-2 rounded ${
                      p.featured ? 'text-[#6A1424] bg-[#6A1424]/10' : 'text-[#6E5451]'
                    }`}
                  >
                    <Star
                      className="w-4 h-4"
                      fill={p.featured ? 'currentColor' : 'none'}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={p.status}
                    onChange={(e) =>
                      void handleQuickStatusChange(p, e.target.value as PropertyStatus)
                    }
                    className="min-h-[40px] px-2.5 text-xs bg-[#F7F5F2] border border-[#E4DDD8] rounded"
                  >
                    {Object.entries(STATUS_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        Status: {label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={p.publishedStatus}
                    onChange={(e) =>
                      void handleQuickPublishChange(p, e.target.value as PublishedStatus)
                    }
                    className="min-h-[40px] px-2.5 text-xs bg-[#F7F5F2] border border-[#E4DDD8] rounded"
                  >
                    {Object.entries(PUB_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        Site: {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-[#E4DDD8]">
                  <button
                    type="button"
                    onClick={() => setEditingProperty(p)}
                    className="flex-1 min-h-[40px] text-xs font-semibold text-[#3F1C20] bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDuplicate(p)}
                    className="flex-1 min-h-[40px] text-xs font-semibold text-[#3F1C20] bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
                  >
                    Duplicar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(p)}
                    className="min-h-[40px] px-3 text-xs font-semibold text-[#941529] bg-[#941529]/10 rounded-md"
                  >
                    Excluir
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Confirmation Modal */}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#E4DDD8] rounded-lg max-w-md w-full p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#3F1C20]">
              Confirmar exclusão
            </h3>
            <p className="text-sm text-[#6E5451]">
              Tem certeza que deseja excluir permanentemente o imóvel{' '}
              <strong className="text-[#3F1C20]">
                {confirmDelete.code} — {confirmDelete.title}
              </strong>
              ? Esta ação não poderá ser desfeita.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="min-h-[40px] px-4 py-2 text-sm font-semibold text-[#3F1C20] bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirmed}
                disabled={busyId === confirmDelete.id}
                className="min-h-[40px] px-4 py-2 text-sm font-semibold text-white bg-[#941529] hover:bg-[#6A1424] rounded-md"
              >
                {busyId === confirmDelete.id ? 'Excluindo...' : 'Excluir imóvel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
