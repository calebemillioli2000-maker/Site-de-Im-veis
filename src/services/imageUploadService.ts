import { auth } from '../lib/firebase';
import { CloudinarySettings, PropertyPhoto } from '../types/property';
import { getCloudinarySettingsAdmin } from './firestoreService';

export interface CompressedImageResult {
  blob: Blob;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  extension: 'jpg' | 'png' | 'webp';
  previewUrl: string;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
}

let cachedCloudinaryConfig: CloudinarySettings | null = null;

export function clearCloudinaryConfigCache(): void {
  cachedCloudinaryConfig = null;
}

export function getEnvCloudinaryConfig(): CloudinarySettings | null {
  const cloudName = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined)?.trim() ?? '';
  const uploadPreset =
    (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined)?.trim() ?? '';
  const folder =
    (import.meta.env.VITE_CLOUDINARY_FOLDER as string | undefined)?.trim() ?? '';

  if (cloudName && uploadPreset) {
    return { cloudName, uploadPreset, folder };
  }
  return null;
}

export async function resolveCloudinaryConfig(): Promise<CloudinarySettings> {
  const fromEnv = getEnvCloudinaryConfig();
  if (fromEnv) return fromEnv;

  if (cachedCloudinaryConfig?.cloudName && cachedCloudinaryConfig?.uploadPreset) {
    return cachedCloudinaryConfig;
  }

  const fromFirestore = await getCloudinarySettingsAdmin().catch(() => null);
  if (fromFirestore?.cloudName && fromFirestore?.uploadPreset) {
    cachedCloudinaryConfig = fromFirestore;
    return fromFirestore;
  }

  throw new Error(
    'Cloudinary ainda não configurado. Acesse Configurações do site > Armazenamento de imagens (Cloudinary) para informar seu Cloud Name e Upload Preset.',
  );
}

function extensionForMime(mime: string): 'jpg' | 'png' | 'webp' {
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  return 'jpg';
}

function normalizeMime(mime: string): 'image/jpeg' | 'image/png' | 'image/webp' {
  if (mime === 'image/png') return 'image/png';
  if (mime === 'image/webp') return 'image/webp';
  return 'image/jpeg';
}

/**
 * Compresses and resizes an image file on the client via Canvas before upload.
 * Outputs JPEG for photos (universal compatibility across browsers and Cloudinary presets)
 * and preserves PNG for transparent brand assets (logo / QR Code).
 */
export async function compressImageFile(
  file: File,
  maxWidth = 1600,
  quality = 0.84,
): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecione apenas arquivos de imagem (JPG, PNG, WebP ou similar).');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Falha ao ler a imagem selecionada.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(
        new Error(
          'Não foi possível processar este arquivo no navegador. Se for foto .HEIC de iPhone, converta para JPG ou PNG.',
        ),
      );
    image.src = dataUrl;
  });

  const ratio = img.width > maxWidth ? maxWidth / img.width : 1;
  const targetWidth = Math.max(1, Math.round(img.width * ratio));
  const targetHeight = Math.max(1, Math.round(img.height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Contexto gráfico indisponível no navegador.');
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const desiredMime: 'image/jpeg' | 'image/png' =
    file.type === 'image/png' || file.type === 'image/svg+xml' ? 'image/png' : 'image/jpeg';

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((b) => resolve(b), desiredMime, quality);
  });

  const finalBlob = blob && blob.size > 0 ? blob : file;
  const finalMime = normalizeMime(finalBlob.type || desiredMime);
  const previewUrl = URL.createObjectURL(finalBlob);

  return {
    blob: finalBlob,
    mimeType: finalMime,
    extension: extensionForMime(finalMime),
    previewUrl,
    originalBytes: file.size,
    compressedBytes: finalBlob.size,
    width: targetWidth,
    height: targetHeight,
  };
}

function formatCloudinaryError(status: number, rawMessage: string): string {
  const lower = rawMessage.toLowerCase();
  if (lower.includes('whitelisted for unsigned uploads') || lower.includes('unsigned')) {
    return 'O Upload Preset no Cloudinary está como "Signed". Abra no Cloudinary: Settings > Upload > Upload presets, edite o preset e mude Signing Mode para "Unsigned" e salve.';
  }
  if (lower.includes('upload preset not found') || lower.includes('preset')) {
    return `Upload Preset não encontrado no Cloudinary (${rawMessage}). Confira o nome exato do preset em Configurações do site.`;
  }
  if (lower.includes('cloud_name') || lower.includes('unknown api key') || status === 404) {
    return 'Cloud Name não encontrado no Cloudinary. Confira o Cloud Name na tela inicial do seu painel Cloudinary.';
  }
  if (lower.includes('format') || lower.includes('file type')) {
    return `O preset do Cloudinary recusou o formato do arquivo (${rawMessage}). Deixe "Allowed formats" vazio no preset do Cloudinary.`;
  }
  return rawMessage
    ? `Erro do Cloudinary: ${rawMessage}`
    : 'Não foi possível enviar a fotografia para o Cloudinary.';
}

async function postToCloudinary(
  blob: Blob,
  fileName: string,
  config: CloudinarySettings,
  targetFolder?: string,
): Promise<{ ok: boolean; status: number; secureUrl?: string; publicId?: string; errorMessage: string }> {
  const formData = new FormData();
  formData.append('file', blob, fileName);
  formData.append('upload_preset', config.uploadPreset.trim());
  if (targetFolder) {
    formData.append('folder', targetFolder);
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName.trim())}/image/upload`;
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      body: formData,
    });
  } catch {
    throw new Error(
      'Falha de conexão ao enviar a imagem para o Cloudinary. Verifique sua internet ou bloqueadores de anúncio.',
    );
  }

  const payload = (await response.json().catch(() => ({}))) as {
    secure_url?: string;
    public_id?: string;
    error?: { message?: string };
  };

  return {
    ok: response.ok && Boolean(payload.secure_url),
    status: response.status,
    secureUrl: payload.secure_url,
    publicId: payload.public_id,
    errorMessage: payload.error?.message || '',
  };
}

/**
 * Uploads optimized images to Cloudinary using an unsigned upload preset,
 * compatible with Firebase Spark (Starter) plan without requiring Firebase Storage.
 */
export async function uploadOptimizedImage(
  compressed: CompressedImageResult,
  folder: 'properties' | 'brand' = 'properties',
  overrideConfig?: CloudinarySettings,
): Promise<{ url: string; storagePath: string; publicId: string }> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Sessão administrativa inválida. Faça login novamente para enviar imagens.');
  }

  if (compressed.blob.size > 5 * 1024 * 1024) {
    throw new Error('A imagem excede o limite de 5 MB mesmo após otimização.');
  }

  const config = overrideConfig ?? (await resolveCloudinaryConfig());
  const baseFolder = (config.folder ?? '').trim().replace(/^\/+|\/+$/g, '');
  const targetFolder = baseFolder ? `${baseFolder}/${folder}` : undefined;
  const fileName = `millioli_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${compressed.extension}`;

  let result = await postToCloudinary(compressed.blob, fileName, config, targetFolder);

  // If the preset uses fixed-folder or restricts dynamic folder overrides, retry without folder parameter
  if (!result.ok && targetFolder && result.errorMessage.toLowerCase().includes('folder')) {
    result = await postToCloudinary(compressed.blob, fileName, config, undefined);
  }

  if (!result.ok || !result.secureUrl) {
    throw new Error(formatCloudinaryError(result.status, result.errorMessage));
  }

  const publicId = result.publicId ?? '';
  return {
    url: result.secureUrl,
    publicId,
    storagePath: publicId ? `cloudinary:${publicId}` : result.secureUrl,
  };
}

/**
 * Tests the Cloudinary Cloud Name + Unsigned Upload Preset by sending a tiny 1x1 PNG pixel.
 */
export async function testCloudinaryConnection(config: CloudinarySettings): Promise<string> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Sessão administrativa inválida. Faça login novamente.');
  }

  const tinyPngBase64 =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
  const byteChars = atob(tinyPngBase64);
  const byteNumbers = new Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i += 1) {
    byteNumbers[i] = byteChars.charCodeAt(i);
  }
  const blob = new Blob([new Uint8Array(byteNumbers)], { type: 'image/png' });

  const baseFolder = (config.folder ?? '').trim().replace(/^\/+|\/+$/g, '');
  let result = await postToCloudinary(blob, 'teste_conexao.png', config, baseFolder || undefined);

  if (!result.ok && baseFolder && result.errorMessage.toLowerCase().includes('folder')) {
    result = await postToCloudinary(blob, 'teste_conexao.png', config, undefined);
  }

  if (!result.ok || !result.secureUrl) {
    throw new Error(formatCloudinaryError(result.status, result.errorMessage));
  }

  return result.secureUrl;
}

/**
 * Removing a photo in the admin unlinks it from Firestore immediately.
 */
export async function deleteUploadedPhoto(_photo: PropertyPhoto): Promise<void> {
  return;
}
