'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { privateBlob } from '@/services/api/client';
import { Button } from '@/components/ui/button';
import { CompanyDialog } from '../company/company-shared';
import { isNativeApp, saveDownload, previewNativePdf } from '@/mobile/native';

// Fetch through authorization; object URLs are local and revoked when the dialog closes.
export function PrivateFilePreview({
  path,
  name,
  mime,
}: {
  path: string;
  name: string;
  mime: string;
}) {
  const [open, setOpen] = useState(false),
    [url, setUrl] = useState(''),
    [error, setError] = useState('');
  const previewable = mime.startsWith('image/') || mime === 'application/pdf';
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    let objectUrl = '';
    privateBlob(path, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(new Blob([blob], { type: mime }));
        setUrl(objectUrl);
      })
      .catch((reason: Error) => {
        if (!controller.signal.aborted) setError(reason.message);
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setUrl('');
    };
  }, [open, path, mime]);
  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={async () => {
          setError('');
          if (isNativeApp() && mime === 'application/pdf') {
            try { await previewNativePdf(await privateBlob(path)); } catch (reason) { setError((reason as Error).message); }
            return;
          }
          setOpen(true);
        }}
      >
        {previewable ? 'Preview' : 'Download'} {name}
      </Button>
      {!open && error && <p role="alert">{error}</p>}
      <CompanyDialog
        open={open}
        onOpenChange={setOpen}
        title={name}
        description="This file is available only to authorized participants."
      >
        {error && <p role="alert">{error}</p>}
        {!url && !error && <p role="status">Loading document…</p>}
        {url && (
          <>
            {mime.startsWith('image/') ? (
              <Image
                src={url}
                alt={name}
                width={1200}
                height={900}
                unoptimized
                style={{ width: '100%', height: 'auto', maxHeight: '65vh', objectFit: 'contain' }}
              />
            ) : mime === 'application/pdf' ? (
              <iframe src={url} title={name} style={{ width: '100%', height: '65vh', border: 0 }} />
            ) : (
              <p>DOCX documents can be downloaded for viewing in your document editor.</p>
            )}
            <Button variant="outline" onClick={() => void privateBlob(path).then((blob) => saveDownload(blob, name)).catch((reason: Error) => setError(reason.message))}>Download file</Button>
          </>
        )}
      </CompanyDialog>
    </>
  );
}
