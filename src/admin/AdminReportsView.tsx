import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { ContactMessage, Property } from '../types/property';
import { formatCurrencyBRL } from '../utils/formatters';

interface AdminReportsViewProps {
  properties: Property[];
  contacts: ContactMessage[];
}

export const AdminReportsView: React.FC<AdminReportsViewProps> = ({
  properties,
  contacts,
}) => {
  const [period, setPeriod] = useState<'all' | '7d' | '30d' | '90d'>('all');

  const isInPeriod = (iso: string): boolean => {
    if (period === 'all') return true;
    const days = period === '7d' ? 7 : period === '30d' ? 30 : 90;
    const diff = (Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24);
    return diff <= days;
  };

  const periodProperties = useMemo(
    () => properties.filter((p) => isInPeriod(p.createdAt)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [properties, period],
  );
  const periodContacts = useMemo(
    () => contacts.filter((c) => isInPeriod(c.createdAt)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [contacts, period],
  );

  const metrics = useMemo(() => {
    return {
      total: periodProperties.length,
      availableSale: periodProperties.filter(
        (p) => p.purpose === 'venda' && p.status === 'disponivel',
      ).length,
      availableRent: periodProperties.filter(
        (p) => p.purpose === 'aluguel' && p.status === 'disponivel',
      ).length,
      closed: periodProperties.filter(
        (p) => p.status === 'vendido' || p.status === 'alugado',
      ).length,
      contacts: periodContacts.length,
    };
  }, [periodProperties, periodContacts]);

  const monthlyEvolution = useMemo(() => {
    const map = new Map<string, { month: string; properties: number; contacts: number }>();

    const touch = (iso: string) => {
      const d = new Date(iso);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = new Intl.DateTimeFormat('pt-BR', {
        month: 'short',
        year: 'numeric',
      }).format(d);
      if (!map.has(key)) {
        map.set(key, { month: label, properties: 0, contacts: 0 });
      }
      return key;
    };

    for (const p of periodProperties) {
      const k = touch(p.createdAt);
      map.get(k)!.properties += 1;
    }
    for (const c of periodContacts) {
      const k = touch(c.createdAt);
      map.get(k)!.contacts += 1;
    }

    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => v);
  }, [periodProperties, periodContacts]);

  const maxCount = Math.max(
    1,
    ...monthlyEvolution.map((m) => Math.max(m.properties, m.contacts)),
  );

  const handleExportCsv = () => {
    const headers = [
      'Codigo',
      'Titulo',
      'Finalidade',
      'Tipo',
      'Status',
      'Publicacao',
      'Cidade',
      'Bairro',
      'Valor_BRL',
      'Area_m2',
      'Data_Cadastro',
    ];
    const escapeCsv = (val: string | number) =>
      `"${String(val).replace(/"/g, '""')}"`;

    const rows = periodProperties.map((p) =>
      [
        p.code,
        p.title,
        p.purpose === 'venda' ? 'Venda' : 'Locação residencial',
        p.type,
        p.status,
        p.publishedStatus,
        p.city,
        p.neighborhood,
        p.price,
        p.areaSqm,
        p.createdAt,
      ]
        .map(escapeCsv)
        .join(';'),
    );

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `relatorio-millioli-imoveis-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#3F1C20]">Relatórios</h1>
          <p className="text-sm text-[#6E5451]">
            Indicadores consolidados diretamente do banco de dados da Millioli Imóveis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as typeof period)}
            aria-label="Filtrar relatório por período"
            className="min-h-[42px] px-3 py-2 text-sm bg-white border border-[#E4DDD8] rounded-md"
          >
            <option value="all">Todo o período</option>
            <option value="7d">Últimos 7 dias</option>
            <option value="30d">Últimos 30 dias</option>
            <option value="90d">Últimos 90 dias</option>
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#6A1424] hover:bg-[#520D1A] rounded-md"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Exportar CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-[#E4DDD8] rounded-lg p-5">
          <p className="text-xs text-[#6E5451]">Imóveis cadastrados</p>
          <p className="text-2xl font-bold text-[#3F1C20] tabular-nums mt-1">
            {metrics.total}
          </p>
        </div>
        <div className="bg-white border border-[#E4DDD8] rounded-lg p-5">
          <p className="text-xs text-[#6E5451]">Disponíveis para venda</p>
          <p className="text-2xl font-bold text-[#6A1424] tabular-nums mt-1">
            {metrics.availableSale}
          </p>
        </div>
        <div className="bg-white border border-[#E4DDD8] rounded-lg p-5">
          <p className="text-xs text-[#6E5451]">Disponíveis para locação</p>
          <p className="text-2xl font-bold text-[#6A1424] tabular-nums mt-1">
            {metrics.availableRent}
          </p>
        </div>
        <div className="bg-white border border-[#E4DDD8] rounded-lg p-5">
          <p className="text-xs text-[#6E5451]">Vendidos e alugados</p>
          <p className="text-2xl font-bold text-[#3F1C20] tabular-nums mt-1">
            {metrics.closed}
          </p>
        </div>
        <div className="bg-white border border-[#E4DDD8] rounded-lg p-5 col-span-2 lg:col-span-1">
          <p className="text-xs text-[#6E5451]">Contatos recebidos</p>
          <p className="text-2xl font-bold text-[#3F1C20] tabular-nums mt-1">
            {metrics.contacts}
          </p>
        </div>
      </div>

      {/* Evolution by Period */}
      <div className="bg-white border border-[#E4DDD8] rounded-lg p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#3F1C20]">
          Evolução de cadastros e contatos por período
        </h2>
        {monthlyEvolution.length === 0 ? (
          <p className="text-sm text-[#6E5451]">
            Ainda não há registros suficientes neste período para exibir a evolução mensal.
          </p>
        ) : (
          <div className="space-y-4">
            {monthlyEvolution.map((item) => (
              <div key={item.month} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#3F1C20]">
                  <span className="capitalize">{item.month}</span>
                  <span className="tabular-nums text-[#6E5451]">
                    {item.properties} imóveis · {item.contacts} contatos
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="h-2.5 bg-[#F7F5F2] rounded overflow-hidden">
                    <div
                      className="h-full bg-[#6A1424]"
                      style={{ width: `${(item.properties / maxCount) * 100}%` }}
                    />
                  </div>
                  <div className="h-2.5 bg-[#F7F5F2] rounded overflow-hidden">
                    <div
                      className="h-full bg-[#3F1C20]"
                      style={{ width: `${(item.contacts / maxCount) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Portfolio Value Summary */}
      <div className="bg-white border border-[#E4DDD8] rounded-lg p-6">
        <h2 className="font-display text-lg font-bold text-[#3F1C20] mb-4">
          Resumo financeiro dos anúncios disponíveis
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="p-4 bg-[#F7F5F2] border border-[#E4DDD8] rounded-md">
            <p className="text-xs text-[#6E5451]">Volume total em imóveis à venda disponíveis</p>
            <p className="text-xl font-bold text-[#6A1424] tabular-nums mt-1">
              {formatCurrencyBRL(
                periodProperties
                  .filter((p) => p.purpose === 'venda' && p.status === 'disponivel')
                  .reduce((sum, p) => sum + p.price, 0),
              )}
            </p>
          </div>
          <div className="p-4 bg-[#F7F5F2] border border-[#E4DDD8] rounded-md">
            <p className="text-xs text-[#6E5451]">
              Soma mensal em imóveis para locação disponíveis
            </p>
            <p className="text-xl font-bold text-[#3F1C20] tabular-nums mt-1">
              {formatCurrencyBRL(
                periodProperties
                  .filter((p) => p.purpose === 'aluguel' && p.status === 'disponivel')
                  .reduce((sum, p) => sum + p.price, 0),
              )}
              /mês
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
