import type { Metadata } from 'next';
import '@/app/globals.css';

export const metadata: Metadata = {
  title: '포토카드 키오스크',
  description: '쿠폰 바코드를 비추면 포토카드가 나와요.',
  icons: { icon: '/card.svg' },
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'PhotoCard' },
  other: { 'mobile-web-app-capable': 'yes' },
};

const Layout = ({ children }: { children: React.ReactNode }) =>
  <html lang="ko"><body>{children}</body></html>;

export default Layout;
