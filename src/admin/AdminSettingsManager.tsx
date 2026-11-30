import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { ImagePlus, RotateCcw, Save } from 'lucide-react';
import { saveSiteSettingsAdmin } from '../services/firestoreService';
import { compressImageFile, uploadOptimizedImage } from '../services/imageUploadService';
import { SiteSettings } from '../types/property';
import { DEFAULT_SITE_SETTINGS } from '../utils/formatters';

interface AdminSettingsManagerProps {
  settings: SiteSettings;
  user: User;
}

export const AdminSettingsManager: React.FC<AdminSettingsManagerProps> = ({
  settings,
  user,
}) => {
  const [form, setForm] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<'logo' | 'qr' | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleImageUpload = async (
    file: File | undefined,
    field: 'logo' | 'qr',
  ) => {
    if (!file) return;
    setErrorMsg(null);
    setUploadingField(field);
    try {
      const compressed = await compressImageFile(file, 900, 0.9);
      const uploaded = await uploadOptimizedImage(compressed, 'brand');
      URL.revokeObjectURL(compressed.previewUrl);
      setForm((prev) => ({
        ...prev,
        [field === 'logo' ? 'logoUrl' : 'qrCodeUrl']: uploaded.url,
      }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao enviar imagem.');
    } finally {
      setUploadingField(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);

    if (form.brandName.trim().length < 2 || form.aboutText.trim().length < 20) {
      setErrorMsg('Preencha o nome da imobiliária e o texto institucional.');
      return;
    }

    setSaving(true);
    try {
      await saveSiteSettingsAdmin(form, user);
      setFeedback('Configurações salvas e aplicadas automaticamente no site público.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao salvar configurações.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#3F1C20]">
          Configurações do site
        </h1>
        <p className="text-sm text-[#6E5451]">
          Atualize os dados institucionais, canais de atendimento, texto sobre a empresa, logo e
          QR Code exibidos no site público.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E4DDD8] rounded-lg p-6 space-y-6"
      >
        {errorMsg && (
          <div className="p-3.5 rounded-md bg-[#941529]/10 border border-[#941529]/30 text-sm text-[#520D1A]">
            {errorMsg}
          </div>
        )}
        {feedback && (
          <div className="p-3.5 rounded-md bg-[#F7F5F2] border border-[#6A1424]/30 text-sm text-[#3F1C20]">
            {feedback}
          </div>
        )}

        {/* Institutional Name & Contact */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
              Nome da imobiliária *
            </label>
            <input
              type="text"
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
              Telefone exibido *
            </label>
            <input
              type="text"
              value={form.phoneDisplay}
              onChange={(e) => setForm({ ...form, phoneDisplay: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
              WhatsApp (com DDI 55 + DDD) *
            </label>
            <input
              type="text"
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              placeholder="5527999681043"
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
              E-mail oficial *
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
              Endereço (Rua, número e bairro) *
            </label>
            <input
              type="text"
              value={form.addressLine1}
              onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
              Cidade, Estado e CEP *
            </label>
            <input
              type="text"
              value={form.addressLine2}
              onChange={(e) => setForm({ ...form, addressLine2: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
            />
          </div>
        </div>

        {/* Institutional About Text */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-4 border-t border-[#E4DDD8]">
          <div>
            <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
              Texto institucional principal (&ldquo;Sobre nós&rdquo;) *
            </label>
            <textarea
              rows={4}
              value={form.aboutText}
              onChange={(e) => setForm({ ...form, aboutText: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
              Texto institucional complementar
            </label>
            <textarea
              rows={4}
              value={form.aboutSecondaryText}
              onChange={(e) => setForm({ ...form, aboutSecondaryText: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
            />
          </div>
        </div>

        {/* Social Media */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#E4DDD8]">
          <div>
            <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
              Link do Facebook
            </label>
            <input
              type="url"
              value={form.facebookUrl}
              onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
              placeholder="https://www.facebook.com/..."
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
              Link do Instagram (opcional)
            </label>
            <input
              type="url"
              value={form.instagramUrl}
              onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
              placeholder="https://www.instagram.com/..."
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
            />
          </div>
        </div>

        {/* Logo & QR Code Assets */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#E4DDD8]">
          <div className="p-4 bg-[#F7F5F2] border border-[#E4DDD8] rounded-lg flex items-center gap-4">
            <img
              src={form.logoUrl}
              alt="Logo atual"
              className="w-16 h-16 object-contain bg-white rounded-md border border-[#E4DDD8] p-1 shrink-0"
            />
            <div className="space-y-2 min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#3F1C20]">Logo / Emblema</p>
              <div className="flex flex-wrap gap-2">
                <label className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-[#E4DDD8] rounded cursor-pointer hover:bg-[#F1ECE8]">
                  <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{uploadingField === 'logo' ? 'Enviando...' : 'Alterar logo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleImageUpload(e.target.files?.[0], 'logo')}
                    className="sr-only"
                  />
                </label>
                {form.logoUrl !== DEFAULT_SITE_SETTINGS.logoUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, logoUrl: DEFAULT_SITE_SETTINGS.logoUrl })
                    }
                    className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 text-xs text-[#6A1424]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Restaurar original</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="p-4 bg-[#F7F5F2] border border-[#E4DDD8] rounded-lg flex items-center gap-4">
            <img
              src={form.qrCodeUrl}
              alt="QR Code atual"
              className="w-16 h-16 object-contain bg-white rounded-md border border-[#E4DDD8] p-1 shrink-0"
            />
            <div className="space-y-2 min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#3F1C20]">QR Code oficial</p>
              <div className="flex flex-wrap gap-2">
                <label className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-[#E4DDD8] rounded cursor-pointer hover:bg-[#F1ECE8]">
                  <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{uploadingField === 'qr' ? 'Enviando...' : 'Alterar QR Code'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleImageUpload(e.target.files?.[0], 'qr')}
                    className="sr-only"
                  />
                </label>
                {form.qrCodeUrl !== DEFAULT_SITE_SETTINGS.qrCodeUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, qrCodeUrl: DEFAULT_SITE_SETTINGS.qrCodeUrl })
                    }
                    className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 text-xs text-[#6A1424]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Restaurar original</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving || uploadingField !== null}
            className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#6A1424] hover:bg-[#520D1A] disabled:opacity-60 rounded-md"
          >
            <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{saving ? 'Salvando...' : 'Salvar configurações do site'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
