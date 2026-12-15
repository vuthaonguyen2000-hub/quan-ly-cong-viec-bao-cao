import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Be_Vietnam_Pro, Tinos } from 'next/font/google';
import './globals.css';
import './report.css';
import { DataProvider } from '@/components/data';

const sans = Be_Vietnam_Pro({ variable: '--font-sans', subsets: ['latin', 'vietnamese'], weight: ['400', '500', '600', '700', '800'] });
const serif = Tinos({ variable: '--font-serif', subsets: ['latin', 'vietnamese'], weight: ['400', '700'], style: ['normal', 'italic'] });

export const metadata: Metadata = {
  title: { default: 'Công việc & Báo cáo', template: '%s · Công việc & Báo cáo' },
  description: 'Quản lý dự án, công việc, KPI và tự động lập báo cáo theo kỳ để trình lãnh đạo.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="vi" className={`${sans.variable} ${serif.variable}`}>
      <body>
        <Suspense fallback={<p style={{ padding: 32 }}>Đang tải…</p>}>
          <DataProvider>{children}</DataProvider>
        </Suspense>
      </body>
    </html>
  );
}
