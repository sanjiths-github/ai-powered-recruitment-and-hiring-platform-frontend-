import { CandidateMatchDetails } from '@/features/recruiter/candidate-matches/candidate-match-details';
export default async function Page({ params }: { params: Promise<{ matchId: string }> }) {
  const { matchId } = await params;
  return <CandidateMatchDetails id={matchId} />;
}
