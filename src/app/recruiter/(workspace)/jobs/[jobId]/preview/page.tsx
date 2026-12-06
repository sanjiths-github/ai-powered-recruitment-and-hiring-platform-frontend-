'use client';
import { useParams } from 'next/navigation';
import { JobDetails } from '@/features/recruiter/jobs/job-details';
export default function Page() {
  const { jobId: id } = useParams<{ jobId: string }>();
  return <JobDetails id={id} preview />;
}
