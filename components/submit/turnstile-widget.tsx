"use client"

import { useEffect, useRef } from "react"
import type { TurnstileAction } from "@/lib/security/turnstile"

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string
          action?: string
          appearance?: "always" | "execute" | "interaction-only"
          theme?: "light" | "dark" | "auto"
          callback?: (token: string) => void
          "expired-callback"?: () => void
          "error-callback"?: () => void
        }
      ) => string
      reset: (widgetId?: string) => void
      remove: (widgetId?: string) => void
    }
    __turnstileScriptPromise?: Promise<void>
  }
}

const TURNSTILE_SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"

const loadTurnstileScript = (): Promise<void> => {
  if (typeof window === "undefined") return Promise.resolve()
  if (window.turnstile) return Promise.resolve()
  if (window.__turnstileScriptPromise) return window.__turnstileScriptPromise

  window.__turnstileScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${TURNSTILE_SCRIPT_SRC}"]`
    )
    if (existing) {
      if (window.turnstile) {
        resolve()
        return
      }
      existing.addEventListener("load", () => resolve(), { once: true })
      existing.addEventListener(
        "error",
        () => {
          window.__turnstileScriptPromise = undefined
          reject(new Error("Failed to load Turnstile script"))
        },
        { once: true }
      )
      return
    }

    const script = document.createElement("script")
    script.src = TURNSTILE_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => {
      window.__turnstileScriptPromise = undefined
      reject(new Error("Failed to load Turnstile verification script"))
    }
    document.head.appendChild(script)
  })

  return window.__turnstileScriptPromise
}

interface TurnstileWidgetProps {
  action: TurnstileAction
  onToken: (token: string) => void
  onExpire?: () => void
  onError?: () => void
  resetNonce?: number
  className?: string
}

export const TurnstileWidget = ({
  action,
  onToken,
  onExpire,
  onError,
  resetNonce = 0,
  className,
}: TurnstileWidgetProps) => {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || ""
  const containerRef = useRef<HTMLDivElement>(null)
  const widgetIdRef = useRef<string | null>(null)
  const onTokenRef = useRef(onToken)
  const onExpireRef = useRef(onExpire)
  const onErrorRef = useRef(onError)

  useEffect(() => {
    onTokenRef.current = onToken
    onExpireRef.current = onExpire
    onErrorRef.current = onError
  }, [onToken, onExpire, onError])

  useEffect(() => {
    if (!siteKey || !containerRef.current) return
    let cancelled = false

    loadTurnstileScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.turnstile) return
        if (widgetIdRef.current) {
          window.turnstile.remove(widgetIdRef.current)
          widgetIdRef.current = null
        }

        widgetIdRef.current = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          action,
          appearance: "interaction-only",
          theme: "light",
          callback: (token) => onTokenRef.current(token),
          "expired-callback": () => {
            onTokenRef.current("")
            onExpireRef.current?.()
          },
          "error-callback": () => {
            onTokenRef.current("")
            onErrorRef.current?.()
          },
        })
      })
      .catch(() => {
        onErrorRef.current?.()
      })

    return () => {
      cancelled = true
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current)
        } catch {
          // Ignore unmount cleanup failures
        }
        widgetIdRef.current = null
      }
    }
  }, [siteKey, action])

  useEffect(() => {
    if (resetNonce === 0) return
    if (widgetIdRef.current && window.turnstile) {
      try {
        window.turnstile.reset(widgetIdRef.current)
      } catch {
        // Ignore reset failure if widget already unmounted
      }
    }
    onTokenRef.current("")
  }, [resetNonce])

  if (!siteKey) return null

  return <div ref={containerRef} className={className} />
}
