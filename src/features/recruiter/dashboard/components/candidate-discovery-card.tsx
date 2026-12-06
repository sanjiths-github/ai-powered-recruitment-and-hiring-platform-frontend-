import { Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
export function CandidateDiscoveryCard({ count }: { count: number }) {
  return (
    <Card className="notice-card discovery-card">
      <span className="notice-icon">
        <Sparkles size={25} />
      </span>
      <div>
        <div className="inline-heading">
          <h2>Candidate discovery</h2>
          <span className="badge badge-lime">AI-assisted</span>
        </div>
        <p>
          {count
            ? `${count} discoverable ${count === 1 ? 'candidate matches' : 'candidates match'} your published roles. Your next great hire could be among them.`
            : 'No stored candidate matches yet. Relevant discoverable profiles will appear as matches become available.'}
        </p>
        <small>
          Based on active jobs, stored relevance scores, and candidate visibility settings.
        </small>
      </div>
      <Button size="sm" asChild>
        <Link href="/recruiter/candidate-matches">Review Matches</Link>
      </Button>
    </Card>
  );
}
