'use client';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PortfolioView, type PortfolioData } from '@/components/portfolio-view';
import { configured, sb } from '@/lib/supabase';

export default function PublicPortfolio() {
  const { slug } = useParams<{ slug: string }>();
  const [d, setD] = useState<PortfolioData | null | undefined>(undefined);
  useEffect(() => { if (!configured) { setD(null); return; } sb().rpc('public_portfolio', { slug }).then(({ data }) => setD((data as PortfolioData) || null)); }, [slug]);
  return (
    <main style={{ padding: 'clamp(12px,3vw,40px)', minHeight: '100vh', background: '#1a1408' }}>
      {d === undefined ? <p style={{ color: '#f3d27a' }}>Đang tải…</p> : d === null ? <p style={{ color: '#f3d27a' }}>Trang này không tồn tại hoặc chưa được công khai.</p> : <PortfolioView d={d} />}
    </main>
  );
}
