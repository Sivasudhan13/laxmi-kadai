const API_BASE = import.meta.env.VITE_API_URL || '';

export interface UploadProgressInfo {
  percent: number;
  etaSeconds: number;
  statusText: string;
}

/**
 * Compresses an image file on the client using an offscreen canvas
 * before uploading, preserving aspect ratio up to maxDimension.
 */
export async function compressImageFile(
  file: File,
  maxDimension = 1600,
  quality = 0.82
): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
    return file;
  }

  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;

  let { width, height } = bitmap;
  if (width > maxDimension || height > maxDimension) {
    const ratio = Math.min(maxDimension / width, maxDimension / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    return file;
  }

  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/jpeg', quality)
  );

  if (!blob || blob.size >= file.size) {
    return file;
  }

  const baseName = file.name.replace(/\.[^/.]+$/, '');
  return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
}

/**
 * Compresses an image and uploads it to /api/admin/upload with live progress and ETA in seconds.
 */
export async function uploadCompressedImage(
  file: File,
  onProgress?: (info: UploadProgressInfo) => void
): Promise<string> {
  onProgress?.({
    percent: 0,
    etaSeconds: 1,
    statusText: 'Compressing...',
  });

  const compressed = await compressImageFile(file);
  const token = localStorage.getItem('laxmi_admin_token');

  return new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE}/api/admin/upload`);
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }

    const startTime = Date.now();
    const initialEta = Math.max(1, Math.ceil(compressed.size / (150 * 1024)));
    onProgress?.({
      percent: 5,
      etaSeconds: initialEta,
      statusText: `Uploading (${initialEta}s left)...`,
    });

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable || event.total <= 0) return;
      const percent = Math.min(99, Math.round((event.loaded / event.total) * 100));
      const elapsedSec = Math.max(0.2, (Date.now() - startTime) / 1000);
      const bytesPerSec = event.loaded / elapsedSec;
      const remainingBytes = Math.max(0, event.total - event.loaded);
      const etaSeconds =
        bytesPerSec > 0 ? Math.max(1, Math.ceil(remainingBytes / bytesPerSec)) : initialEta;

      onProgress?.({
        percent,
        etaSeconds,
        statusText:
          remainingBytes === 0
            ? 'Finishing (1s)...'
            : `Uploading ${percent}% (~${etaSeconds}s)...`,
      });
    };

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300 && data.url) {
          const resolvedUrl = data.url.startsWith('/uploads')
            ? `${API_BASE}${data.url}`
            : data.url;
          resolve(resolvedUrl);
        } else {
          reject(new Error(data.message || `Upload failed (${xhr.status})`));
        }
      } catch {
        reject(new Error(`Upload failed (${xhr.status})`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error during upload'));

    const fd = new FormData();
    fd.append('image', compressed);
    xhr.send(fd);
  });
}
