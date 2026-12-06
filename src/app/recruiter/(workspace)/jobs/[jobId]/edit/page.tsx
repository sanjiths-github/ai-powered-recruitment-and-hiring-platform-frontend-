'use client';
import { useParams } from 'next/navigation';
import { JobEditor } from '@/features/recruiter/jobs/components/forms/job-editor';
export default function Page() {
  const { jobId: id } = useParams<{ jobId: string }>();
  return <JobEditor id={id} />;
}
