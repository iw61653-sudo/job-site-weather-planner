import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Job Site Weather Planner',
  description: 'See which job sites can work over the next five days.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <div className="shell" id="main">
          {children}
        </div>
      </body>
    </html>
  );
}
