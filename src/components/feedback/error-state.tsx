'use client';

import { CircleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function ErrorState({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div className="error-state" role="alert">
      <CircleAlert size={24} />
      <h2>We couldn’t load this information</h2>
      <p>{message}</p>
      {retry && (
        <Button variant="outline" onClick={retry}>
          Try again
        </Button>
      )}
    </div>
  );
}
