import { Suspense } from 'react';
import { PublicRecruiterProfile } from '@/features/recruiter/profile/public-profile';
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <PublicRecruiterProfile id={id} />
    </Suspense>
  );
}
