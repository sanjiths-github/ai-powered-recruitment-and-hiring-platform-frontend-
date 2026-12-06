'use client';
import { Button } from '@/components/ui/button';
export default function Error({reset}:{reset:()=>void}){return <main id="main-content" className="company-page"><h1>Interviews could not be loaded</h1><p>Your saved interview records have not been changed.</p><Button onClick={reset}>Try again</Button></main>;}
