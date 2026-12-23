"use client"

import { Suspense, useEffect, useRef } from "react"
import { usePathname, useSearchParams } from "next/navigation"
import Script from "next/script"

interface DeferredGoogleAnalyticsProps {
  gaId: string
}

interface AnalyticsWindow {
  gtag?: (...args: unknown[]) => void
  google_tag_manager?: Record<string, unknown>
}

// The queue starts right away, so events sent before Google's script arrives wait in it. The first
// page view states its own address because Google reads the address only once its script runs.
const buildQueueScript = (gaId: string) => `
window.dataLayer = window.dataLayer || [];
function gtag(){window.dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${gaId}', { send_page_view: false });
gtag('event', 'page_view', { page_location: location.href, page_title: document.title, page_referrer: document.referrer || undefined });`

const withoutHash = (url: string) => url.split("#")[0]

// Google's script counts client navigations itself, but only those made after it has loaded.
const EarlyPageViews = ({ gaId }: DeferredGoogleAnalyticsProps) => {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const lastUrl = useRef<string | null>(null)

  useEffect(() => {
    const url = window.location.href
    const previousUrl = lastUrl.current
    lastUrl.current = url
    // A jump to a heading changes only the hash, and is not a new page view.
    if (!previousUrl || withoutHash(previousUrl) === withoutHash(url)) return

    const { gtag, google_tag_manager: loadedTags } =
      window as unknown as AnalyticsWindow
    if (loadedTags?.[gaId]) return
    gtag?.("event", "page_view", {
      page_location: url,
      page_title: document.title,
      page_referrer: previousUrl,
    })
  }, [gaId, pathname, searchParams])

  return null
}

export const DeferredGoogleAnalytics = ({
  gaId,
}: DeferredGoogleAnalyticsProps) => (
  <>
    <Script
      id="google-analytics-queue"
      dangerouslySetInnerHTML={{ __html: buildQueueScript(gaId) }}
    />
    <Script
      src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
      strategy="lazyOnload"
    />
    <Suspense fallback={null}>
      <EarlyPageViews gaId={gaId} />
    </Suspense>
  </>
)
