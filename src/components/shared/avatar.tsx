'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { initials } from '@/lib/utils';
import { privateBlob } from '@/services/api/client';
import { useSession } from '@/stores/session.store';

export function Avatar({
  name,
  path,
  className = '',
}: {
  name: string;
  path?: string;
  className?: string;
}) {
  const [url, setUrl] = useState<string>();
  const userId = useSession((state) => state.user?.id);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    let imageUrl: string | undefined;
    void privateBlob(path, controller.signal)
      .then((blob) => {
        imageUrl = URL.createObjectURL(blob);
        setUrl(imageUrl);
      })
      .catch(() => {});
    return () => {
      controller.abort();
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    };
  }, [path, userId]);
  return (
    <span className={`avatar ${className}`} aria-label={name}>
      {url && path ? (
        <Image src={url} alt={name} width={40} height={40} unoptimized />
      ) : (
        initials(name)
      )}
    </span>
  );
}
