import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Plus,
  RefreshCw,
  Save,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  compressImageFile,
  deleteUploadedPhoto,
  uploadOptimizedImage,
} from '../services/imageUploadService';
import { generateUniquePropertyCode } from '../services/firestoreService';
import {
  Property,
  PropertyCreateInput,
  PropertyPhoto,
  PropertyPurpose,
  PropertyStatus,
  PropertyType,
  PublishedStatus,
} from '../types/property';

interface AdminPropertyFormProps {
  initialProperty?: Property | null;
  allProperties: Property[];
  onSave: (input: PropertyCreateInput, existing?: Property | null) => Promise<void>;
  onCancel: () => void;
}

const PROPERTY_TYPES: PropertyType[] = [
  'Casa',
  'Apartamento',
  'Terreno',
  'Sala Comercial',
  'Loja',
  'Galpão',
  'Outros',
];

const STEPS = [
  { id: 1, label: '1. Principais e Publicação' },
  { id: 2, label: '2. Localização' },
  { id: 3, label: '3. Características e Valores' },
  { id: 4, label: '4. Descrição e Fotografias' },
] as const;

export const AdminPropertyForm: React.FC<AdminPropertyFormProps> = ({
  initialProperty,
  allProperties,
  onSave,
  onCancel,
}) => {
  const isEditing = Boolean(initialProperty);
  const [step, setStep] = useState<number>(1);
  const [saving, setSaving] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [newFeature, setNewFeature] = useState('');
  const [photoUrlInput, setPhotoUrlInput] = useState('');

  const [form, setForm] = useState<PropertyCreateInput>(() => {
    if (initialProperty) {
      return {
        code: initialProperty.code,
        title: initialProperty.title,
        purpose: initialProperty.purpose,
        type: initialProperty.type,
        status: initialProperty.status,
        publishedStatus: initialProperty.publishedStatus,
        featured: initialProperty.featured,
        featuredOrder: initialProperty.featuredOrder,
        isDemo: false,
        price: initialProperty.price,
        condoFee: initialProperty.condoFee,
        iptuAnnual: initialProperty.iptuAnnual,
        otherFees: initialProperty.otherFees,
        state: initialProperty.state,
        city: initialProperty.city,
        neighborhood: initialProperty.neighborhood,
        street: initialProperty.street ?? '',
        streetNumber: initialProperty.streetNumber ?? '',
        complement: initialProperty.complement ?? '',
        zipCode: initialProperty.zipCode ?? '',
        showFullAddress: initialProperty.showFullAddress,
        addressHint: initialProperty.addressHint,
        areaSqm: initialProperty.areaSqm,
        builtAreaSqm: initialProperty.builtAreaSqm,
        bedrooms: initialProperty.bedrooms,
        suites: initialProperty.suites,
        bathrooms: initialProperty.bathrooms,
        garageSpots: initialProperty.garageSpots,
        livingRooms: initialProperty.livingRooms,
        otherCharacteristics: initialProperty.otherCharacteristics ?? '',
        shortSummary: initialProperty.shortSummary,
        description: initialProperty.description,
        features: initialProperty.features,
        additionalInfo: initialProperty.additionalInfo ?? '',
        photos: initialProperty.photos,
      };
    }

    return {
      code: generateUniquePropertyCode(allProperties, 'venda'),
      title: '',
      purpose: 'venda',
      type: 'Casa',
      status: 'disponivel',
      publishedStatus: 'publicado',
      featured: false,
      featuredOrder: 10,
      isDemo: false,
      price: 0,
      state: 'ES',
      city: 'Guarapari',
      neighborhood: '',
      street: '',
      streetNumber: '',
      complement: '',
      zipCode: '',
      showFullAddress: false,
      addressHint: '',
      areaSqm: 0,
      bedrooms: 0,
      bathrooms: 0,
      garageSpots: 0,
      shortSummary: '',
      description: '',
      features: [],
      additionalInfo: '',
      photos: [],
    };
  });

  const handlePurposeChange = (purpose: PropertyPurpose) => {
    setForm((prev) => ({
      ...prev,
      purpose,
      code: isEditing ? prev.code : generateUniquePropertyCode(allProperties, purpose),
    }));
  };

  const handlePhotoUpload = async (files: FileList | null, replaceIndex?: number) => {
    if (!files || files.length === 0) return;
    setErrorMsg(null);
    setUploadingPhotos(true);
    try {
      const nextPhotos = [...form.photos];
      for (let i = 0; i < files.length; i += 1) {
        const compressed = await compressImageFile(files[i]);
        const uploaded = await uploadOptimizedImage(compressed, 'properties');
        URL.revokeObjectURL(compressed.previewUrl);

        const photoObj: PropertyPhoto = {
          id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: uploaded.url,
          storagePath: uploaded.storagePath,
          publicId: uploaded.publicId,
          alt: form.title.trim() || `Fotografia do imóvel ${form.code}`,
          isPrimary: nextPhotos.length === 0 && replaceIndex === undefined,
          order: replaceIndex ?? nextPhotos.length,
        };

        if (typeof replaceIndex === 'number' && i === 0) {
          const old = nextPhotos[replaceIndex];
          if (old) void deleteUploadedPhoto(old);
          nextPhotos[replaceIndex] = { ...photoObj, isPrimary: old?.isPrimary };
        } else {
          nextPhotos.push(photoObj);
        }
      }
      setForm((prev) => ({ ...prev, photos: nextPhotos.slice(0, 20) }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao enviar fotografia.');
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleSetPrimaryPhoto = (idx: number) => {
    const selected = form.photos[idx];
    if (!selected) return;
    const reordered = [
      { ...selected, isPrimary: true, order: 0 },
      ...form.photos
        .filter((_, i) => i !== idx)
        .map((p, i) => ({ ...p, isPrimary: false, order: i + 1 })),
    ];
    setForm((prev) => ({ ...prev, photos: reordered }));
  };

  const handleMovePhoto = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= form.photos.length) return;
    const next = [...form.photos];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setForm((prev) => ({
      ...prev,
      photos: next.map((p, i) => ({ ...p, isPrimary: i === 0, order: i })),
    }));
  };

  const handleRemovePhoto = (idx: number) => {
    const target = form.photos[idx];
    if (target) void deleteUploadedPhoto(target);
    const next = form.photos
      .filter((_, i) => i !== idx)
      .map((p, i) => ({ ...p, isPrimary: i === 0, order: i }));
    setForm((prev) => ({ ...prev, photos: next }));
  };

  const handleAddPhotoByUrl = () => {
    setErrorMsg(null);
    const trimmed = photoUrlInput.trim();
    if (!trimmed) return;
    if (!/^https:\/\/.+/i.test(trimmed)) {
      setErrorMsg('Informe uma URL válida iniciada por https:// para adicionar a imagem.');
      return;
    }
    const nextPhotos = [
      ...form.photos,
      {
        id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        url: trimmed,
        alt: form.title.trim() || `Fotografia do imóvel ${form.code}`,
        isPrimary: form.photos.length === 0,
        order: form.photos.length,
      },
    ].slice(0, 20);
    setForm((prev) => ({ ...prev, photos: nextPhotos }));
    setPhotoUrlInput('');
  };

  const handleAddFeature = () => {
    const trimmed = newFeature.trim();
    if (!trimmed) return;
    setForm((prev) => ({
      ...prev,
      features: [...prev.features, trimmed].slice(0, 30),
    }));
    setNewFeature('');
  };

  const validateAndSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (form.title.trim().length < 3) {
      setStep(1);
      setErrorMsg('Informe o título do anúncio (mínimo 3 caracteres).');
      return;
    }
    if (!/^[a-zA-Z0-9_-]{2,32}$/.test(form.code.trim())) {
      setStep(1);
      setErrorMsg('O código do imóvel deve conter apenas letras, números, hífen ou sublinhado.');
      return;
    }
    if (form.city.trim().length < 2 || form.neighborhood.trim().length < 2) {
      setStep(2);
      setErrorMsg('Informe a cidade e o bairro do imóvel.');
      return;
    }
    if (!form.price || form.price <= 0) {
      setStep(3);
      setErrorMsg('Informe o valor de venda ou locação mensal.');
      return;
    }
    if (form.description.trim().length < 10) {
      setStep(4);
      setErrorMsg('Informe a descrição completa do imóvel (mínimo 10 caracteres).');
      return;
    }

    setSaving(true);
    try {
      await onSave(form, initialProperty);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao salvar o imóvel.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={validateAndSubmit}
      className="bg-white border border-[#E4DDD8] rounded-lg overflow-hidden"
    >
      {/* Form Header */}
      <div className="px-6 py-4 border-b border-[#E4DDD8] flex flex-wrap items-center justify-between gap-3 bg-[#F7F5F2]">
        <div>
          <h2 className="font-display text-xl font-bold text-[#3F1C20]">
            {isEditing ? `Editar imóvel · ${initialProperty?.code}` : 'Cadastrar novo imóvel'}
          </h2>
          <p className="text-xs text-[#6E5451]">
            Preencha as etapas abaixo e clique em salvar para atualizar o catálogo.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[40px] px-3.5 py-1.5 text-xs font-semibold text-[#3F1C20] bg-white border border-[#E4DDD8] hover:bg-[#F1ECE8] rounded-md"
        >
          Cancelar
        </button>
      </div>

      {/* Stepper Tabs */}
      <div className="px-6 pt-4 border-b border-[#E4DDD8] flex flex-wrap gap-2">
        {STEPS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setStep(s.id)}
            className={`min-h-[40px] px-3.5 py-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
              step === s.id
                ? 'border-[#6A1424] text-[#6A1424]'
                : 'border-transparent text-[#6E5451] hover:text-[#3F1C20]'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="p-6 space-y-6">
        {errorMsg && (
          <div
            role="alert"
            className="p-3.5 rounded-md bg-[#941529]/10 border border-[#941529]/30 text-sm text-[#520D1A]"
          >
            {errorMsg}
          </div>
        )}

        {/* Step 1: Main Info & Publishing */}
        {step === 1 && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                  Título do anúncio *
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Ex.: Casa ampla com área gourmet em Itapebussu"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                  Código exclusivo *
                </label>
                <input
                  type="text"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                  Finalidade *
                </label>
                <select
                  value={form.purpose}
                  onChange={(e) => handlePurposeChange(e.target.value as PropertyPurpose)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
                >
                  <option value="venda">Venda</option>
                  <option value="aluguel">Aluguel (Locação residencial)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                  Tipo de imóvel *
                </label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value as PropertyType })}
                  className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
                >
                  {PROPERTY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                  Status comercial *
                </label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as PropertyStatus })}
                  className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
                >
                  <option value="disponivel">Disponível</option>
                  <option value="reservado">Reservado</option>
                  <option value="vendido">Vendido</option>
                  <option value="alugado">Alugado</option>
                  <option value="inativo">Inativo</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                  Visibilidade no site *
                </label>
                <select
                  value={form.publishedStatus}
                  onChange={(e) =>
                    setForm({ ...form, publishedStatus: e.target.value as PublishedStatus })
                  }
                  className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
                >
                  <option value="publicado">Publicado</option>
                  <option value="rascunho">Rascunho</option>
                  <option value="inativo">Inativo</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E4DDD8]">
              <label className="flex items-center gap-3 p-3.5 bg-[#F7F5F2] border border-[#E4DDD8] rounded-md cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="w-4 h-4 accent-[#6A1424]"
                />
                <div className="text-xs">
                  <span className="font-semibold text-[#3F1C20] block">
                    Exibir em &ldquo;Imóveis em destaque&rdquo;
                  </span>
                  <span className="text-[#6E5451]">Aparece na página inicial</span>
                </div>
              </label>

              <div>
                <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                  Ordem de destaque
                </label>
                <input
                  type="number"
                  min={0}
                  max={9999}
                  value={form.featuredOrder}
                  onChange={(e) =>
                    setForm({ ...form, featuredOrder: Number(e.target.value || 0) })
                  }
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md tabular-nums"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Location */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                  Estado (UF) *
                </label>
                <input
                  type="text"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  placeholder="ES"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                  Cidade *
                </label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="Guarapari"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                  Bairro *
                </label>
                <input
                  type="text"
                  value={form.neighborhood}
                  onChange={(e) => setForm({ ...form, neighborhood: e.target.value })}
                  placeholder="Itapebussu"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-6">
                <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                  Rua / Logradouro
                </label>
                <input
                  type="text"
                  value={form.street ?? ''}
                  onChange={(e) => setForm({ ...form, street: e.target.value })}
                  placeholder="Av. Antônio Guimarães"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                  Número
                </label>
                <input
                  type="text"
                  value={form.streetNumber ?? ''}
                  onChange={(e) => setForm({ ...form, streetNumber: e.target.value })}
                  placeholder="508"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                  Complemento
                </label>
                <input
                  type="text"
                  value={form.complement ?? ''}
                  onChange={(e) => setForm({ ...form, complement: e.target.value })}
                  placeholder="Apto 302"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                  CEP
                </label>
                <input
                  type="text"
                  value={form.zipCode ?? ''}
                  onChange={(e) => setForm({ ...form, zipCode: e.target.value })}
                  placeholder="29210-190"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <label className="flex items-start gap-3 p-3.5 bg-[#F7F5F2] border border-[#E4DDD8] rounded-md cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showFullAddress}
                  onChange={(e) => setForm({ ...form, showFullAddress: e.target.checked })}
                  className="w-4 h-4 mt-0.5 accent-[#6A1424]"
                />
                <div className="text-xs">
                  <span className="font-semibold text-[#3F1C20] block">
                    Exibir endereço completo publicamente no site
                  </span>
                  <span className="text-[#6E5451]">
                    Quando desmarcado, visitantes veem apenas Bairro, Cidade e Estado.
                  </span>
                </div>
              </label>

              <div>
                <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                  Referência de localização (texto público)
                </label>
                <input
                  type="text"
                  value={form.addressHint}
                  onChange={(e) => setForm({ ...form, addressHint: e.target.value })}
                  placeholder="Ex.: Próximo a supermercados e vias principais"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Specs & Pricing */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-[#3F1C20] mb-3">
                Características físicas (deixe 0 quando não se aplicar ao tipo de imóvel)
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#3F1C20] mb-1">
                    Área total (m²)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.areaSqm}
                    onChange={(e) => setForm({ ...form, areaSqm: Number(e.target.value || 0) })}
                    className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3F1C20] mb-1">
                    Área construída (m²)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.builtAreaSqm ?? 0}
                    onChange={(e) =>
                      setForm({ ...form, builtAreaSqm: Number(e.target.value || 0) })
                    }
                    className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3F1C20] mb-1">
                    Quartos
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.bedrooms}
                    onChange={(e) => setForm({ ...form, bedrooms: Number(e.target.value || 0) })}
                    className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3F1C20] mb-1">
                    Suítes
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.suites ?? 0}
                    onChange={(e) => setForm({ ...form, suites: Number(e.target.value || 0) })}
                    className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3F1C20] mb-1">
                    Banheiros
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.bathrooms}
                    onChange={(e) =>
                      setForm({ ...form, bathrooms: Number(e.target.value || 0) })
                    }
                    className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3F1C20] mb-1">
                    Vagas
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.garageSpots}
                    onChange={(e) =>
                      setForm({ ...form, garageSpots: Number(e.target.value || 0) })
                    }
                    className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3F1C20] mb-1">
                    Salas
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.livingRooms ?? 0}
                    onChange={(e) =>
                      setForm({ ...form, livingRooms: Number(e.target.value || 0) })
                    }
                    className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                Outras características (opcional)
              </label>
              <input
                type="text"
                value={form.otherCharacteristics ?? ''}
                onChange={(e) => setForm({ ...form, otherCharacteristics: e.target.value })}
                placeholder="Ex.: Posição solar nascente, elevador, portaria 24h"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
              />
            </div>

            <div className="pt-4 border-t border-[#E4DDD8]">
              <h3 className="text-sm font-semibold text-[#3F1C20] mb-3">Valores (R$)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                    {form.purpose === 'aluguel'
                      ? 'Valor do aluguel mensal (R$) *'
                      : 'Valor de venda (R$) *'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.price || ''}
                    onChange={(e) => setForm({ ...form, price: Number(e.target.value || 0) })}
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                    Condomínio mensal (R$)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.condoFee ?? ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        condoFee: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                    IPTU anual (R$)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.iptuAnnual ?? ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        iptuAnnual: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                    Outras taxas (R$)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.otherFees ?? ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        otherFees: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md tabular-nums"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Description & Photo Manager */}
        {step === 4 && (
          <div className="space-y-6">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                  Resumo curto (opcional)
                </label>
                <input
                  type="text"
                  value={form.shortSummary}
                  onChange={(e) => setForm({ ...form, shortSummary: e.target.value })}
                  placeholder="Breve síntese exibida nos destaques"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                  Descrição completa do imóvel *
                </label>
                <textarea
                  rows={5}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Descreva os ambientes, acabamentos, localização e diferenciais."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                  Diferenciais do imóvel
                </label>
                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    value={newFeature}
                    onChange={(e) => setNewFeature(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddFeature();
                      }
                    }}
                    placeholder="Ex.: Varanda gourmet, Piscina, Energia solar..."
                    className="flex-1 min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
                  />
                  <button
                    type="button"
                    onClick={handleAddFeature}
                    className="min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-[#6A1424] hover:bg-[#520D1A] rounded-md inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Adicionar</span>
                  </button>
                </div>
                {form.features.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {form.features.map((feat, i) => (
                      <div
                        key={`${feat}-${i}`}
                        className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#F7F5F2] border border-[#E4DDD8] rounded-md text-xs text-[#3F1C20]"
                      >
                        <span>{feat}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              features: prev.features.filter((_, idx) => idx !== i),
                            }))
                          }
                          aria-label={`Remover ${feat}`}
                          className="text-[#6E5451] hover:text-[#941529]"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
                  Informações adicionais (opcional)
                </label>
                <textarea
                  rows={2}
                  value={form.additionalInfo ?? ''}
                  onChange={(e) => setForm({ ...form, additionalInfo: e.target.value })}
                  placeholder="Condições de pagamento, aceita financiamento, documentação, etc."
                  className="w-full px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
                />
              </div>
            </div>

            {/* Photo Upload & Ordering Tool */}
            <div className="pt-5 border-t border-[#E4DDD8] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#3F1C20]">
                    Fotografias do anúncio ({form.photos.length}/20)
                  </h3>
                  <p className="text-xs text-[#6E5451]">
                    As imagens são otimizadas automaticamente e enviadas ao Cloudinary. A primeira
                    foto será a capa do anúncio.
                  </p>
                </div>

                <label className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#6A1424] hover:bg-[#520D1A] rounded-md cursor-pointer transition-colors">
                  <ImagePlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{uploadingPhotos ? 'Enviando...' : 'Adicionar fotografias'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploadingPhotos}
                    onChange={(e) => {
                      void handlePhotoUpload(e.target.files);
                      e.target.value = '';
                    }}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="url"
                  value={photoUrlInput}
                  onChange={(e) => setPhotoUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddPhotoByUrl();
                    }
                  }}
                  placeholder="Ou cole o link direto de uma imagem (https://res.cloudinary.com/...)"
                  className="flex-1 min-h-[42px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
                />
                <button
                  type="button"
                  onClick={handleAddPhotoByUrl}
                  className="min-h-[42px] px-4 py-2 text-xs font-semibold text-[#6A1424] bg-white border border-[#6A1424]/30 hover:bg-[#F7F5F2] rounded-md inline-flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Adicionar por link</span>
                </button>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="p-3.5 rounded-md bg-[#941529]/10 border border-[#941529]/30 text-sm text-[#520D1A]"
                >
                  {errorMsg}
                </div>
              )}

              {form.photos.length === 0 ? (
                <div className="p-8 border border-dashed border-[#E4DDD8] rounded-lg text-center text-sm text-[#6E5451] bg-[#F7F5F2]">
                  Nenhuma fotografia adicionada ainda. Utilize o botão acima para enviar imagens.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {form.photos.map((photo, idx) => (
                    <div
                      key={photo.id}
                      className="border border-[#E4DDD8] rounded-lg overflow-hidden bg-[#F7F5F2] flex flex-col"
                    >
                      <div className="relative aspect-[4/3] bg-white">
                        {photo.kind === 'lot_blueprint' ? (
                          <div className="w-full h-full flex items-center justify-center text-xs text-[#6E5451] p-4 text-center">
                            Planta esquemática do lote ({photo.alt})
                          </div>
                        ) : (
                          <img
                            src={photo.url}
                            alt={photo.alt}
                            className="w-full h-full object-cover"
                          />
                        )}
                        {idx === 0 && (
                          <span className="absolute top-0 left-0 bg-[#6A1424] text-white text-[11px] font-semibold px-2.5 py-1">
                            Foto principal
                          </span>
                        )}
                      </div>

                      <div className="p-2.5 flex items-center justify-between gap-1 bg-white border-t border-[#E4DDD8]">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMovePhoto(idx, -1)}
                            disabled={idx === 0}
                            title="Mover para antes"
                            className="p-1.5 rounded hover:bg-[#F7F5F2] disabled:opacity-30 text-[#3F1C20]"
                          >
                            <ArrowUp className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMovePhoto(idx, 1)}
                            disabled={idx === form.photos.length - 1}
                            title="Mover para depois"
                            className="p-1.5 rounded hover:bg-[#F7F5F2] disabled:opacity-30 text-[#3F1C20]"
                          >
                            <ArrowDown className="w-4 h-4" aria-hidden="true" />
                          </button>
                          {idx !== 0 && (
                            <button
                              type="button"
                              onClick={() => handleSetPrimaryPhoto(idx)}
                              title="Definir como foto principal"
                              className="p-1.5 rounded hover:bg-[#F7F5F2] text-[#6A1424]"
                            >
                              <Star className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <label
                            title="Substituir imagem"
                            className="p-1.5 rounded hover:bg-[#F7F5F2] text-[#3F1C20] cursor-pointer"
                          >
                            <RefreshCw className="w-4 h-4" aria-hidden="true" />
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                void handlePhotoUpload(e.target.files, idx);
                                e.target.value = '';
                              }}
                              className="sr-only"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(idx)}
                            title="Remover fotografia"
                            className="p-1.5 rounded hover:bg-[#941529]/10 text-[#941529]"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer Navigation & Save */}
      <div className="px-6 py-4 bg-[#F7F5F2] border-t border-[#E4DDD8] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {step > 1 && (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="min-h-[44px] px-4 py-2 text-sm font-semibold text-[#3F1C20] bg-white border border-[#E4DDD8] hover:bg-[#F1ECE8] rounded-md"
            >
              Etapa anterior
            </button>
          )}
          {step < 4 && (
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              className="min-h-[44px] px-4 py-2 text-sm font-semibold text-[#6A1424] bg-white border border-[#6A1424]/30 hover:bg-[#F1ECE8] rounded-md"
            >
              Próxima etapa
            </button>
          )}
        </div>

        <button
          type="submit"
          disabled={saving || uploadingPhotos}
          className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#6A1424] hover:bg-[#520D1A] disabled:opacity-60 rounded-md transition-colors"
        >
          <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{saving ? 'Salvando...' : isEditing ? 'Salvar alterações' : 'Cadastrar imóvel'}</span>
        </button>
      </div>
    </form>
  );
};
