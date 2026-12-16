'use client';
import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { DEFAULT_THEME, THEMES } from '@/lib/themes';

export function ThemePicker() {
  const [cur, setCur] = useState(DEFAULT_THEME);
  useEffect(() => { setCur(document.documentElement.dataset.theme || DEFAULT_THEME); }, []);
  const pick = (id: string) => { document.documentElement.setAttribute('data-theme', id); try { localStorage.setItem('theme', id); } catch {} setCur(id); };
  return (
    <section className="card" style={{ display: 'grid', gap: 14 }}>
      <div className="ch"><h2>Bảng màu giao diện</h2><span className="small mute">Bấm để thử ngay, lựa chọn được lưu trên máy này</span></div>
      <div className="themes">
        {THEMES.map((t) => (
          <button type="button" key={t.id} className={'theme' + (cur === t.id ? ' on' : '')} onClick={() => pick(t.id)} aria-pressed={cur === t.id}>
            <span className="sw">{t.swatch.map((c) => <i key={c} style={{ background: c }} />)}</span>
            <strong>{t.name}{cur === t.id && <Check size={15} />}</strong>
            <span className="small mute">{t.note}</span>
          </button>))}
      </div>
    </section>
  );
}
