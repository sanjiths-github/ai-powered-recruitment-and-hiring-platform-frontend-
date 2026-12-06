import { InterviewsDashboard } from '@/features/recruiter/interviews/interviews-dashboard';
export default async function Page({searchParams}:{searchParams:Promise<{schedule?:string}>}){const params=await searchParams;return <InterviewsDashboard openSchedule={params.schedule==='1'}/>;}
