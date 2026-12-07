'use client';

import { usePathname } from 'next/navigation';
import Navbar from './Navbar';
import Footer from './Footer';

export default function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === '/gobbler-escape' || pathname === '/gobbler-escape/') return <>{children}</>;
  return <div className="pt-16"><Navbar />{children}<Footer /></div>;
}
