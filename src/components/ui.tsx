'use client';
import { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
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
// màu cũ (vàng/nâu, rồi bộ ClickUp) được đổi sang màu pastel kẹo ngọt khi hiển thị
const C = { lav: '#9b7bff', pink: '#ff6fa5', mint: '#2fc59a', peach: '#ff8a65', sky: '#4fa8f7', grape: '#c77dff', soda: '#22b8c4', grey: '#a3a9c2', blue: '#6f7cff' };
const OLD: Record<string, string> = { '#a87a00': C.lav, '#1f5f8b': C.sky, '#8c2f45': C.pink, '#2f6b4f': C.mint, '#5b3f8c': C.grape, '#b4541a': C.peach, '#3d4a5c': C.soda, '#6f7d1a': C.pink, '#1d3f8f': C.blue, '#0f7b5f': C.mint, '#8e1b3a': C.pink, '#4f46e5': C.lav, '#0e7c86': C.soda, '#7a2e6b': C.grape, '#475569': C.grey, '#0369a1': C.sky,
  '#7b68ee': C.lav, '#4194f6': C.sky, '#fc6d7b': C.pink, '#078d3b': C.mint, '#f76808': C.peach, '#a43cb4': C.grape, '#12b5cb': C.soda, '#e8459b': C.pink, '#87909e': C.grey };
export const projColor = (p?: Project | null) => { const c = (p?.color || '').toLowerCase(); return /^#[0-9a-f]{6}$/.test(c) ? OLD[c] || c : C.grey; };

/** Nút xóa hai bước: bấm lần đầu để hỏi lại, bấm lần nữa trong 4 giây để xóa thật. */
export function DelBtn({ onDel, label = 'Xóa' }: { onDel: () => void; label?: string }) {
  const [ask, setAsk] = useState(false);
  useEffect(() => { if (!ask) return; const t = setTimeout(() => setAsk(false), 4000); return () => clearTimeout(t); }, [ask]);
  return (
    <button type="button" className={'act del' + (ask ? ' ask' : '')} title={label} aria-label={ask ? 'Bấm lần nữa để xóa' : label}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); if (ask) { setAsk(false); onDel(); } else setAsk(true); }}>
      <Trash2 size={14} />{ask ? 'Xóa thật?' : <span className="lbl">{label}</span>}
    </button>
  );
}
