'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useData } from '@/components/data';

export default function Home() {
  const { ready, session } = useData(); const r = useRouter();
  useEffect(() => { if (ready) r.replace(session ? '/dashboard' : '/login'); }, [ready, session, r]);
  return <p style={{ padding: 32 }} className="mute">Đang tải…</p>;
}
