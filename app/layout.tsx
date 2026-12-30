import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Rickysfashionempire | Beautiful bedding, softer living',
  description: 'Discover considered bedding, Turkish duvet sets and home comforts at Rickysfashionempire.',
  metadataBase: new URL('https://rickysfashionempire.com'),
  openGraph: { title: 'Rickysfashionempire', description: 'Beautiful bedding for the moments that matter most.', type: 'website' },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
