import { ApplicantDetailsPage } from '@/features/recruiter/applicants/applicant-details';
export default async function Page({ params }: { params: Promise<{ applicationId: string }> }) {
  const { applicationId } = await params;
  return <ApplicantDetailsPage id={applicationId} />;
}
