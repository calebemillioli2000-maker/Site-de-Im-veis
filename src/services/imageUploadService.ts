import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, storage } from '../lib/firebase';
import { PropertyPhoto } from '../types/property';

export interface CompressedImageResult {
  blob: Blob;
  mimeType: 'image/webp' | 'image/jpeg';
  previewUrl: string;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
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
 * Uploads optimized images directly to Firebase Storage under /properties or /brand.
 */
export async function uploadOptimizedImage(
  compressed: CompressedImageResult,
  folder: 'properties' | 'brand' = 'properties',
): Promise<{ url: string; storagePath: string }> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Sessão administrativa inválida. Faça login novamente para enviar imagens.');
  }

  if (compressed.blob.size > 5 * 1024 * 1024) {
    throw new Error('A imagem excede o limite de 5 MB mesmo após otimização.');
  }

  const safeName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.webp`;
  const storagePath = `${folder}/${safeName}`;

  try {
    const storageRef = ref(storage, storagePath);
    await uploadBytes(storageRef, compressed.blob, {
      contentType: compressed.mimeType,
      customMetadata: {
        uploadedBy: user.uid,
      },
    });
    const url = await getDownloadURL(storageRef);
    return { url, storagePath };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'storage/unauthorized') {
      throw new Error(
        'Permissão negada no Firebase Storage. Verifique se as regras de storage.rules foram publicadas no Firebase Console.',
      );
    }
    if (code === 'storage/bucket-not-found' || code === 'storage/unknown') {
      throw new Error(
        'Firebase Storage não está habilitado ou configurado neste projeto. Ative o Storage no Firebase Console.',
      );
    }
    throw new Error('Não foi possível enviar a fotografia para o Firebase Storage.');
  }
}

export async function deleteUploadedPhoto(photo: PropertyPhoto): Promise<void> {
  if (!photo.storagePath) return;
  const cleanPath = photo.storagePath.startsWith('firebase:')
    ? photo.storagePath.replace('firebase:', '')
    : photo.storagePath;
  try {
    await deleteObject(ref(storage, cleanPath));
  } catch {
    // Ignore non-fatal cleanup error if file was already removed
  }
}
