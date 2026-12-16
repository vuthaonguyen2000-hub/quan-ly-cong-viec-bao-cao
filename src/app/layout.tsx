import { DEFAULT_THEME, themeScript } from '@/lib/themes';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Inter, Plus_Jakarta_Sans, Tinos } from 'next/font/google';
import './globals.css';
import './report.css';
import { DataProvider } from '@/components/data';

const sans = Inter({ variable: '--font-sans', subsets: ['latin', 'vietnamese'] });
const jakarta = Plus_Jakarta_Sans({ variable: '--font-jakarta', subsets: ['latin', 'vietnamese'] });
const serif = Tinos({ variable: '--font-serif', subsets: ['latin', 'vietnamese'], weight: ['400', '700'], style: ['normal', 'italic'] });

export const metadata: Metadata = {
  title: { default: 'Công việc & Báo cáo', template: '%s · Công việc & Báo cáo' },
  description: 'Quản lý dự án, công việc, KPI và tự động lập báo cáo theo kỳ để trình lãnh đạo.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="vi" data-theme={DEFAULT_THEME} suppressHydrationWarning className={`${sans.variable} ${serif.variable} ${jakarta.variable}`}>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>
        <Suspense fallback={<p style={{ padding: 32 }}>Đang tải…</p>}>
          <DataProvider>{children}</DataProvider>
        </Suspense>
      </body>
    </html>
  );
}
