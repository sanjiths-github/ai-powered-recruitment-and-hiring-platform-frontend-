import { CandidateJob } from '@/features/recruiter/profile/candidate-job';
export default async function Page({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  return <CandidateJob id={jobId} />;
}
