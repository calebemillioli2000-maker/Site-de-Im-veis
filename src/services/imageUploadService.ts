import { auth } from '../lib/firebase';
import { CloudinarySettings, PropertyPhoto } from '../types/property';
import { getCloudinarySettingsAdmin } from './firestoreService';

export interface CompressedImageResult {
  blob: Blob;
  mimeType: 'image/webp' | 'image/jpeg';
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
    (import.meta.env.VITE_CLOUDINARY_FOLDER as string | undefined)?.trim() || 'millioli-imoveis';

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

/**
 * Compresses and resizes an image file on the client via Canvas before upload,
 * preventing oversized payloads and ensuring fast loading on the public site.
 */
export async function compressImageFile(
  file: File,
  maxWidth = 1600,
  quality = 0.82,
): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecione apenas arquivos de imagem (JPG, PNG ou WebP).');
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
    image.onerror = () => reject(new Error('Não foi possível processar a imagem.'));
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

  const mimeType: 'image/webp' | 'image/jpeg' = 'image/webp';
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('Erro na compressão da imagem.'));
      },
      mimeType,
      quality,
    );
  });

  const previewUrl = URL.createObjectURL(blob);
  return {
    blob,
    mimeType,
    previewUrl,
    originalBytes: file.size,
    compressedBytes: blob.size,
    width: targetWidth,
    height: targetHeight,
  };
}

/**
 * Uploads optimized images to Cloudinary using an unsigned upload preset,
 * compatible with Firebase Spark (Starter) plan without requiring Firebase Storage.
 */
export async function uploadOptimizedImage(
  compressed: CompressedImageResult,
  folder: 'properties' | 'brand' = 'properties',
): Promise<{ url: string; storagePath: string; publicId: string }> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Sessão administrativa inválida. Faça login novamente para enviar imagens.');
  }

  if (compressed.blob.size > 5 * 1024 * 1024) {
    throw new Error('A imagem excede o limite de 5 MB mesmo após otimização.');
  }

  const config = await resolveCloudinaryConfig();
  const baseFolder = (config.folder || 'millioli-imoveis').replace(/^\/+|\/+$/g, '');
  const targetFolder = baseFolder ? `${baseFolder}/${folder}` : folder;
  const fileName = `millioli_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.webp`;

  const formData = new FormData();
  formData.append('file', compressed.blob, fileName);
  formData.append('upload_preset', config.uploadPreset);
  formData.append('folder', targetFolder);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/image/upload`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      body: formData,
    });
  } catch {
    throw new Error(
      'Falha de conexão ao enviar a imagem para o Cloudinary. Verifique sua internet e tente novamente.',
    );
  }

  const payload = (await response.json().catch(() => ({}))) as {
    secure_url?: string;
    public_id?: string;
    error?: { message?: string };
  };

  if (!response.ok || !payload.secure_url) {
    const cloudErr = payload.error?.message || '';
    if (cloudErr.toLowerCase().includes('preset')) {
      throw new Error(
        `Upload Preset inválido no Cloudinary (${cloudErr}). Verifique se o preset está definido como Unsigned em Configurações.`,
      );
    }
    if (cloudErr.toLowerCase().includes('cloud_name') || response.status === 404) {
      throw new Error(
        'Cloud Name do Cloudinary não encontrado. Confira o nome configurado em Configurações do site.',
      );
    }
    throw new Error(
      cloudErr
        ? `Erro no Cloudinary: ${cloudErr}`
        : 'Não foi possível enviar a fotografia para o Cloudinary.',
    );
  }

  const publicId = payload.public_id ?? '';
  return {
    url: payload.secure_url,
    publicId,
    storagePath: publicId ? `cloudinary:${publicId}` : payload.secure_url,
  };
}

/**
 * Removing a photo in the admin unlinks it from Firestore immediately.
 * (Client-side deletion on Cloudinary requires private API Secret, which is never exposed in frontend code.)
 */
export async function deleteUploadedPhoto(_photo: PropertyPhoto): Promise<void> {
  return;
}
