import type { Metadata } from 'next'
import Script from 'next/script'
import { GoogleAnalytics } from '@next/third-parties/google'
import { EnquiryTracker } from '@/components/enquiry-tracker'
import { LoaderWrapper } from '@/components/loader-wrapper'
import { ThemeProvider } from '@/components/providers'
import { GSAPProvider } from '@/components/gsap-provider'
import { MagneticCursor } from '@/components/animations/magnetic-cursor'
import { SITE_URL, DEFAULT_OG_IMAGE } from '@/lib/site'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Sheraz Ahmed — Solutions Architect & AI Product Builder',
    template: '%s | Sheraz Ahmed'
  },
  description: 'Sheraz Ahmed — Solutions Architect, engineering leader, AI product builder. Essays, ventures, and consulting.',
  openGraph: {
    title: 'Sheraz Ahmed — Solutions Architect & AI Product Builder',
    description: 'Sheraz Ahmed — Solutions Architect, engineering leader, AI product builder. Essays, ventures, and consulting.',
    url: SITE_URL,
    siteName: 'Sheraz Ahmed',
    locale: 'en_US',
    type: 'website',
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sheraz Ahmed — Solutions Architect & AI Product Builder',
    description: 'Sheraz Ahmed — Solutions Architect, engineering leader, AI product builder. Essays, ventures, and consulting.',
    creator: '@sheraz_ahmd',
    images: [DEFAULT_OG_IMAGE.url],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: '/favicon.png',
    apple: '/favicon.png',
  },
}

const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" data-theme="dark" data-density="regular" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&family=Instrument+Sans:wght@400;500;600&family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
        <script id="theme-init" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `(function(){try{var s=localStorage.getItem('isheraz.theme');if(s){document.documentElement.setAttribute('data-theme',s);}else{var d=window.matchMedia&&window.matchMedia('(prefers-color-scheme:dark)').matches;document.documentElement.setAttribute('data-theme',d?'dark':'light');}}catch(e){}})()` }} />
        <script id="js-check" dangerouslySetInnerHTML={{ __html: `document.documentElement.classList.add('js')` }} suppressHydrationWarning />
        {process.env.NEXT_PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN && (
          <script 
            defer 
            src="https://static.cloudflareinsights.com/beacon.min.js" 
            data-cf-beacon={`{"token": "${process.env.NEXT_PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN}"}`} 
          />
        )}
      </head>
      <body suppressHydrationWarning>
        <ThemeProvider>
          <GSAPProvider>
            <LoaderWrapper />
            <MagneticCursor />
            {children}
          </GSAPProvider>
        </ThemeProvider>
      </body>
      {gaMeasurementId ? <GoogleAnalytics gaId={gaMeasurementId} /> : null}
      {gaMeasurementId ? <EnquiryTracker /> : null}
      <Script
        src="https://huxton-collector-1040079170895.us-central1.run.app/h.js?s=hx_KY6kAVqUOd6pJAAo"
        strategy="afterInteractive"
        async
      />
    </html>
  )
}
