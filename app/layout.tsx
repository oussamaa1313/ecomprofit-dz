import type { Metadata } from 'next';
import './style.css';
export const metadata: Metadata = { title: 'EcomProfit DZ | حاسبة أرباح التجارة الإلكترونية', description: 'احسب تكاليفك وأرباحك في التجارة الإلكترونية' };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="ar" dir="rtl"><body>{children}</body></html>; }
