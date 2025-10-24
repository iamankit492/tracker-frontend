import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Study Tracker',
  description: 'Track your study progress and connect with peers',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-100">
        {children}
      </body>
    </html>
  );
}
