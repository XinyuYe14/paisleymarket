import { Fraunces, Inter } from 'next/font/google';
import Script from 'next/script';
import Header from '@/components/Header';
import './globals.css';

const SITE = 'Paisley Markets';

const display = Fraunces({ subsets: ['latin'], variable: '--font-display', weight: ['600', '700'] });
const body = Inter({ subsets: ['latin'], variable: '--font-body' });

export const metadata = {
  title: { default: SITE, template: `%s | ${SITE}` },
  description: 'Christmas markets and seasonal events in Paisley: browse stalls, see what is on and apply to trade.',
};

export default function RootLayout({ children }) {
  const umamiId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;

  return (
    <html lang="en-GB" className={`${display.variable} ${body.variable}`}>
      <body>
        {umamiId && (
          <Script
            src="https://cloud.umami.is/script.js"
            data-website-id={umamiId}
            strategy="afterInteractive"
          />
        )}
        <Header />
        <main>{children}</main>
        <footer className="site-footer">
          <div className="wrap">
            <span>{SITE} · Paisley, Renfrewshire</span>
            <span>
              <a href="/privacy">Privacy</a> · Proof of concept for COMP10020 (UWS) · Photos: Pexels
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
