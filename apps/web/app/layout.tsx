import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'ViralLens | Chat with your documents', description: 'Private AI-powered document workspace' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
