import { PrivateInbox } from '@/features/recruiter/messages/private-inbox';
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ conversationId?: string; applicationId?: string }>;
}) {
  const params = await searchParams;
  return (
    <PrivateInbox
      key={params.conversationId ?? params.applicationId ?? 'all'}
      candidate
      preferredConversationId={params.conversationId}
      preferredApplicationId={params.applicationId}
    />
  );
}
