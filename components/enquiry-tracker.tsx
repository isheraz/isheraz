'use client'

import { useEffect } from 'react'

type EnquiryLinkType = 'mailto' | 'consulting_cta'

type GtagFn = (...args: unknown[]) => void

function safeLinkUrl(linkType: EnquiryLinkType, linkUrl?: string) {
  if (!linkUrl) return undefined
  if (linkType === 'mailto' || linkUrl.toLowerCase().startsWith('mailto:')) return 'mailto:'
  return linkUrl
}

function safeLinkText(linkText?: string) {
  const text = (linkText || '')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, 120)
  return text || undefined
}

export function trackEnquiryClick(linkType: EnquiryLinkType, linkUrl?: string, linkText?: string) {
  if (typeof window === 'undefined') return
  const gtag = (window as Window & { gtag?: GtagFn }).gtag
  if (!gtag) return

  const params: Record<string, string> = {
    event_category: 'engagement',
    link_type: linkType,
    page_path: window.location.pathname,
  }
  const url = safeLinkUrl(linkType, linkUrl)
  if (url) params.link_url = url
  const text = safeLinkText(linkText)
  if (text) params.link_text = text

  gtag('event', 'enquiry_click', params)
}

function enquiryTarget(target: EventTarget | null): { linkType: EnquiryLinkType; href: string; text: string } | null {
  if (!(target instanceof Element)) return null
  const anchor = target.closest('a')
  if (!anchor) return null

  const href = anchor.getAttribute('href') || ''
  if (href.startsWith('#') || href.startsWith('/#')) return null

  const isMailto = href.toLowerCase().startsWith('mailto:')
  const isTierCta = anchor.classList.contains('tier-cta')
  if (!isMailto && !isTierCta) return null

  const text = (anchor.textContent || anchor.getAttribute('aria-label') || '').trim()
  return {
    linkType: isMailto ? 'mailto' : 'consulting_cta',
    href,
    text,
  }
}

/** Records enquiry clicks. Checkout buttons are tracked in handleCheckout so they are not double-counted. */
export function EnquiryTracker() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const match = enquiryTarget(event.target)
      if (!match) return
      trackEnquiryClick(match.linkType, match.href, match.text)
    }

    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])

  return null
}
