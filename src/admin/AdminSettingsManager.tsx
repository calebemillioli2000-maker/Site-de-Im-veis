import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { CheckCircle2, Cloud, ImagePlus, RotateCcw, Save } from 'lucide-react';
import {
  getCloudinarySettingsAdmin,
  saveCloudinarySettingsAdmin,
  saveSiteSettingsAdmin,
} from '../services/firestoreService';
import {
  clearCloudinaryConfigCache,
  compressImageFile,
  getEnvCloudinaryConfig,
  testCloudinaryConnection,
  uploadOptimizedImage,
} from '../services/imageUploadService';
import { CloudinarySettings, SiteSettings } from '../types/property';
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

  const envCloudinary = getEnvCloudinaryConfig();
  const [cloudinaryForm, setCloudinaryForm] = useState<CloudinarySettings>({
    cloudName: envCloudinary?.cloudName ?? '',
    uploadPreset: envCloudinary?.uploadPreset ?? '',
    folder: envCloudinary?.folder ?? 'millioli-imoveis',
  });
  const [savingCloudinary, setSavingCloudinary] = useState(false);
  const [testingCloudinary, setTestingCloudinary] = useState(false);
  const [cloudinaryFeedback, setCloudinaryFeedback] = useState<string | null>(null);
  const [cloudinaryError, setCloudinaryError] = useState<string | null>(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  useEffect(() => {
    let active = true;
    void getCloudinarySettingsAdmin()
      .then((saved) => {
        if (!active || !saved) return;
        setCloudinaryForm({
          cloudName: saved.cloudName || envCloudinary?.cloudName || '',
          uploadPreset: saved.uploadPreset || envCloudinary?.uploadPreset || '',
          folder: saved.folder || envCloudinary?.folder || 'millioli-imoveis',
        });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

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

  const validateCloudinaryFields = (): {
    cloudName: string;
    uploadPreset: string;
    folder: string;
  } | null => {
    const cloudName = cloudinaryForm.cloudName.trim();
    const uploadPreset = cloudinaryForm.uploadPreset.trim();
    const folder = (cloudinaryForm.folder ?? '').trim();

    if (!/^[a-zA-Z0-9_.-]{2,100}$/.test(cloudName)) {
      setCloudinaryError(
        'Informe um Cloud Name válido (apenas letras, números, ponto, hífen ou sublinhado).',
      );
      return null;
    }
    if (!/^[a-zA-Z0-9_. -]{2,120}$/.test(uploadPreset)) {
      setCloudinaryError(
        'Informe um Upload Preset válido (letras, números, espaços, ponto, hífen ou sublinhado).',
      );
      return null;
    }
    return { cloudName, uploadPreset, folder };
  };

  const handleSaveCloudinary = async (e: React.FormEvent) => {
    e.preventDefault();
    setCloudinaryError(null);
    setCloudinaryFeedback(null);

    const validated = validateCloudinaryFields();
    if (!validated) return;

    setSavingCloudinary(true);
    try {
      await saveCloudinarySettingsAdmin(validated, user);
      clearCloudinaryConfigCache();
      setCloudinaryFeedback(
        'Integração com o Cloudinary salva! Clique em "Testar envio" para confirmar que o preset está aceitando imagens.',
      );
    } catch (err) {
      setCloudinaryError(
        err instanceof Error ? err.message : 'Erro ao salvar configurações do Cloudinary.',
      );
    } finally {
      setSavingCloudinary(false);
    }
  };

  const handleTestCloudinary = async () => {
    setCloudinaryError(null);
    setCloudinaryFeedback(null);

    const validated = validateCloudinaryFields();
    if (!validated) return;

    setTestingCloudinary(true);
    try {
      await testCloudinaryConnection(validated);
      await saveCloudinarySettingsAdmin(validated, user);
      clearCloudinaryConfigCache();
      setCloudinaryFeedback(
        'Conexão testada com sucesso e salva! O envio de fotografias no painel administrativo está funcionando.',
      );
    } catch (err) {
      setCloudinaryError(
        err instanceof Error ? err.message : 'Falha ao testar conexão com o Cloudinary.',
      );
    } finally {
      setTestingCloudinary(false);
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

      {/* Cloudinary Image Storage Configuration */}
      <form
        onSubmit={handleSaveCloudinary}
        className="bg-white border border-[#E4DDD8] rounded-lg p-6 space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#F7F5F2] border border-[#E4DDD8] flex items-center justify-center text-[#6A1424] shrink-0">
              <Cloud className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#3F1C20]">
                Armazenamento de imagens (Cloudinary)
              </h2>
              <p className="text-xs text-[#6E5451] mt-0.5">
                Mantém todo o banco de dados no Firebase gratuito (Starter) e armazena as fotos
                dos imóveis na sua conta gratuita do Cloudinary.
              </p>
            </div>
          </div>

          <span className="text-xs font-semibold px-2.5 py-1 rounded bg-[#F7F5F2] border border-[#E4DDD8] text-[#3F1C20]">
            {envCloudinary
              ? 'Ativo via variáveis da Vercel'
              : cloudinaryForm.cloudName && cloudinaryForm.uploadPreset
                ? 'Configurado no painel'
                : 'Aguardando configuração'}
          </span>
        </div>

        {cloudinaryError && (
          <div className="p-3.5 rounded-md bg-[#941529]/10 border border-[#941529]/30 text-sm text-[#520D1A]">
            {cloudinaryError}
          </div>
        )}
        {cloudinaryFeedback && (
          <div className="p-3.5 rounded-md bg-[#F7F5F2] border border-[#6A1424]/30 text-sm text-[#3F1C20]">
            {cloudinaryFeedback}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
              Cloud Name *
            </label>
            <input
              type="text"
              value={cloudinaryForm.cloudName}
              onChange={(e) =>
                setCloudinaryForm((prev) => ({ ...prev, cloudName: e.target.value }))
              }
              placeholder="Ex.: dxyz123abc"
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
              Upload Preset (Unsigned) *
            </label>
            <input
              type="text"
              value={cloudinaryForm.uploadPreset}
              onChange={(e) =>
                setCloudinaryForm((prev) => ({ ...prev, uploadPreset: e.target.value }))
              }
              placeholder="Ex.: millioli_unsigned"
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3F1C20] mb-1.5">
              Pasta padrão no Cloudinary
            </label>
            <input
              type="text"
              value={cloudinaryForm.folder ?? 'millioli-imoveis'}
              onChange={(e) =>
                setCloudinaryForm((prev) => ({ ...prev, folder: e.target.value }))
              }
              placeholder="millioli-imoveis"
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md"
            />
          </div>
        </div>

        <div className="p-3.5 rounded-md bg-[#F7F5F2] border border-[#E4DDD8] text-xs text-[#6E5451] space-y-1">
          <p className="font-semibold text-[#3F1C20]">Como configurar o Preset sem erro no Cloudinary:</p>
          <p>
            1. Em cloudinary.com, copie o <strong>Cloud Name</strong> na página inicial (ex.:{' '}
            <code>dxyz123abc</code>).
          </p>
          <p>
            2. Vá em <strong>Settings &gt; Upload &gt; Upload presets &gt; Add upload preset</strong>,
            mude <strong>Signing Mode</strong> para <strong>Unsigned</strong>, deixe{' '}
            <strong>Allowed formats</strong> vazio (ou com <code>jpg, png</code>) e clique em{' '}
            <strong>Save</strong>.
          </p>
          <p>
            3. Copie o nome exato do preset criado (campo <em>Upload preset name</em>) e clique em{' '}
            <strong>Testar envio e salvar</strong> abaixo.
          </p>
        </div>

        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={() => void handleTestCloudinary()}
            disabled={testingCloudinary || savingCloudinary}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#6A1424] bg-white border border-[#6A1424]/40 hover:bg-[#F7F5F2] disabled:opacity-60 rounded-md"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{testingCloudinary ? 'Testando conexão...' : 'Testar envio e salvar'}</span>
          </button>

          <button
            type="submit"
            disabled={savingCloudinary || testingCloudinary}
            className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#6A1424] hover:bg-[#520D1A] disabled:opacity-60 rounded-md"
          >
            <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {savingCloudinary ? 'Salvando Cloudinary...' : 'Salvar configuração'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
