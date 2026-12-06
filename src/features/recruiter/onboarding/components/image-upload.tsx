'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { ImagePlus, LoaderCircle, Check } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { uploadImage } from '../services/onboarding.service';

export function ImageUpload({
  label,
  path,
  wide = false,
  saved = false,
}: {
  label: string;
  path: string;
  wide?: boolean;
  saved?: boolean;
}) {
  const [preview, setPreview] = useState<string>();
  const mutation = useMutation({ mutationFn: (file: File) => uploadImage(path, file) });
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  return (
    <div className={`image-upload ${wide ? 'image-upload-wide' : ''}`}>
      <label>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          disabled={mutation.isPending}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            mutation.mutate(file, { onSuccess: () => setPreview(URL.createObjectURL(file)) });
          }}
        />
        {preview ? (
          <Image src={preview} alt={`${label} preview`} width={120} height={80} unoptimized />
        ) : (
          <ImagePlus size={24} />
        )}
        <span>
          {mutation.isPending ? (
            <LoaderCircle size={16} className="spin" />
          ) : mutation.isSuccess || saved ? (
            <Check size={16} />
          ) : null}
          {label}
        </span>
        <small>PNG, JPEG or WebP · up to 2 MB</small>
      </label>
      {mutation.error && (
        <p className="field-error" role="alert">
          {mutation.error.message}
        </p>
      )}
    </div>
  );
}
