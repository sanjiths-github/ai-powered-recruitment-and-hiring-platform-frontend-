'use client';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

interface NativeBridge {
  persistSession(): Promise<void>;
  restoreSession(): Promise<void>;
  clearSession(): Promise<void>;
  pickDocument(): Promise<{ name: string; mime: string; base64: string }>;
  saveDocument(input: { name: string; mime: string; base64: string }): Promise<{ saved: boolean }>;
  retryWorkspace(): Promise<void>;
  previewPdf(input: { base64: string }): Promise<void>;
}
export const RecruitmentNative = registerPlugin<NativeBridge>('RecruitmentNative');
export const isNativeApp = () => Capacitor.isNativePlatform();
export async function persistNativeSession() { if (isNativeApp()) await RecruitmentNative.persistSession(); }
export async function restoreNativeSession() { if (isNativeApp()) await RecruitmentNative.restoreSession(); }
export async function clearNativeSession() { if (isNativeApp()) await RecruitmentNative.clearSession(); }
export async function openExternal(url: string) {
  const parsed = new URL(url);
  if (!['https:', 'http:'].includes(parsed.protocol)) throw new Error('Unsupported external link.');
  if (isNativeApp()) await Browser.open({ url: parsed.href }); else window.location.assign(parsed.href);
}

// Android document/camera pickers return files to the existing, authorized upload endpoints.
export async function nativeDocument(): Promise<File> {
  const result = await RecruitmentNative.pickDocument();
  return new File([Uint8Array.from(atob(result.base64), (c) => c.charCodeAt(0))], result.name, { type: result.mime });
}
export async function nativePhoto(): Promise<File> {
  const photo = await Camera.getPhoto({ quality: 85, resultType: CameraResultType.Uri, source: CameraSource.Prompt, promptLabelHeader: 'Attach an image', promptLabelPhoto: 'Choose photo', promptLabelPicture: 'Take photo' });
  if (!photo.webPath) throw new Error('No image selected.');
  const blob = await (await fetch(photo.webPath)).blob();
  return new File([blob], `photo-${Date.now()}.${photo.format}`, { type: blob.type || `image/${photo.format}` });
}
export async function saveDownload(blob: Blob, name: string) {
  if (isNativeApp()) {
    if (blob.size > 20 * 1024 * 1024) throw new Error('Native downloads are limited to 20 MB.');
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.onerror = () => reject(new Error('Unable to read download.')); reader.readAsDataURL(blob);
    });
    await RecruitmentNative.saveDocument({ name, mime: blob.type || 'application/octet-stream', base64 });
    return;
  }
  const url = URL.createObjectURL(blob), anchor = document.createElement('a');
  anchor.href = url; anchor.download = name; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export async function previewNativePdf(blob: Blob) {
  if (blob.size > 20 * 1024 * 1024) throw new Error('PDF preview is limited to 20 MB.');
  const base64 = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.onerror = () => reject(new Error('Unable to open PDF.')); reader.readAsDataURL(blob); });
  await RecruitmentNative.previewPdf({ base64 });
}
