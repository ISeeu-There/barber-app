export interface OptimizedImageResult {
  dataUrl: string;
  originalBytes: number;
  optimizedBytes: number;
  savingsPercent: number;
  width: number;
  height: number;
}

/**
 * Optimizes an uploaded image in the browser using HTML5 Canvas:
 * - Scales down disproportionately large images to <= maxDimension px
 * - Encodes to compact WebP (falling back to JPEG)
 * - Steps down compression quality if needed to stay under maxBytes
 */
export async function optimizeImageFile(
  file: File,
  options?: {
    maxDimension?: number;
    maxBytes?: number;
    initialQuality?: number;
  }
): Promise<OptimizedImageResult> {
  const maxDimension = options?.maxDimension ?? 640;
  const maxBytes = options?.maxBytes ?? 160_000;
  const initialQuality = options?.initialQuality ?? 0.76;

  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPEG, PNG, or WebP).');
  }

  const originalBytes = file.size;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode selected image file.'));
      el.src = objectUrl;
    });

    const srcW = img.naturalWidth || img.width || 640;
    const srcH = img.naturalHeight || img.height || 640;
    const scale = Math.min(1, maxDimension / Math.max(srcW, srcH));
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is unavailable.');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const qualities = [initialQuality, 0.64, 0.52, 0.4];
    let bestDataUrl = '';

    for (const q of qualities) {
      let candidate = canvas.toDataURL('image/webp', q);
      if (!candidate.startsWith('data:image/webp')) {
        candidate = canvas.toDataURL('image/jpeg', q);
      }
      bestDataUrl = candidate;
      const estimatedBytes = Math.ceil((candidate.length * 3) / 4);
      if (estimatedBytes <= maxBytes) {
        break;
      }
    }

    const optimizedBytes = Math.ceil((bestDataUrl.length * 3) / 4);
    const savingsPercent =
      originalBytes > 0
        ? Math.max(0, Math.round(((originalBytes - optimizedBytes) / originalBytes) * 100))
        : 0;

    return {
      dataUrl: bestDataUrl,
      originalBytes,
      optimizedBytes,
      savingsPercent,
      width: targetW,
      height: targetH,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function formatBytesCompact(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}
