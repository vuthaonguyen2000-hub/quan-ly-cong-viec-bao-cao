'use client';
import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { Project, Task } from '@/lib/types';
import { ST } from '@/lib/types';
import { isLate } from '@/lib/report';

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="modal-bg" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="mh" style={{ padding: '18px 22px 0' }}>
          <h2 style={{ fontSize: 22 }}>{title}</h2>
          <button type="button" className="iconbtn" onClick={onClose} aria-label="Đóng"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const Bar = ({ v, c }: { v: number; c?: string }) => (
  <div className="bar"><b style={{ width: `${Math.max(0, Math.min(100, v))}%`, background: c }} /></div>
);
export const Chip = ({ name, color }: { name: string; color: string }) => (
  <span className="chip" style={{ ['--c' as string]: color }}>{name}</span>
);
export const Fold = ({ color, w, h }: { color: string; w?: number; h?: number }) => (
  <span className="fold" style={{ ['--c' as string]: color, width: w, height: h }} aria-hidden />
);
export function StatusPill({ t }: { t: Task }) {
  if (isLate(t)) return <span className="pill late">Trễ hạn</span>;
  return <span className={`pill ${t.status}`}>{ST[t.status]}</span>;
}
export const Avatar = ({ name }: { name: string }) => {
  const parts = name.trim().split(/\s+/); const ini = ((parts[parts.length - 1] || '?')[0] || '?').toUpperCase();
  return <span className="avatar" title={name}>{ini}</span>;
};
export function Empty({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return <div className="empty"><h3>{title}</h3><p className="mute">{text}</p><div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>{children}</div></div>;
}
// màu cũ có sắc vàng/nâu được đổi sang màu mới khi hiển thị
const OLD: Record<string, string> = { '#a87a00': '#7b68ee', '#1f5f8b': '#4194f6', '#8c2f45': '#fc6d7b', '#2f6b4f': '#078d3b', '#5b3f8c': '#a43cb4', '#b4541a': '#f76808', '#3d4a5c': '#12b5cb', '#6f7d1a': '#e8459b', '#1d3f8f': '#7b68ee', '#0f7b5f': '#078d3b', '#8e1b3a': '#fc6d7b', '#4f46e5': '#7b68ee', '#0e7c86': '#12b5cb', '#7a2e6b': '#a43cb4', '#475569': '#87909e', '#0369a1': '#4194f6' };
export const projColor = (p?: Project | null) => { const c = (p?.color || '').toLowerCase(); return /^#[0-9a-f]{6}$/.test(c) ? OLD[c] || c : '#87909e'; };
