import { InterviewsDashboard } from '@/features/recruiter/interviews/interviews-dashboard';
export default async function Page({params}:{params:Promise<{interviewId:string}>}){const {interviewId}=await params;return <InterviewsDashboard interviewId={interviewId} initialTab="AI Preparation"/>;}
