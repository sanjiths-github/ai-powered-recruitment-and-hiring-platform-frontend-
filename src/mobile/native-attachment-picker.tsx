'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { nativePhoto, nativeDocument } from './native';
import { useNativeApp } from './mobile-runtime';
export function NativeAttachmentPicker({ onFiles, disabled }: { onFiles: (files: File[]) => void; disabled?: boolean }) {
  const native = useNativeApp(), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  if (!native) return null;
  async function choose(photo: boolean) { setBusy(true); setError(''); try { const file = await (photo ? nativePhoto() : nativeDocument()); onFiles([file]); } catch (reason) { setError((reason as Error).message); } finally { setBusy(false); } }
  return <div className="private-toolbar"><Button type="button" variant="outline" disabled={disabled || busy} onClick={() => void choose(true)}>Camera or photos</Button><Button type="button" variant="outline" disabled={disabled || busy} onClick={() => void choose(false)}>Choose document</Button>{error && <p role="alert">{error}</p>}</div>;
}
