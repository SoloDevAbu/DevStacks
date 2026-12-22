import { RESEND_API_URL, type EmailTemplate } from "@/constants/email"
import { SITE_CONFIG } from "@/constants/site"

export type TemplateVariables = Record<string, string>

export const escapeHtml =(value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")

// Resend inserts {{{VAR}}} unescaped, so user-written text goes in twice: raw for the subject and
// plain-text body, escaped as KEY_HTML for the HTML body.
export const withHtmlVariant = (key: string, value: string): TemplateVariables => ({
  [key]: value,
  [`${key}_HTML`]: escapeHtml(value),
})

interface TemplateEmail {
  // Told why an email wasn't accepted: Resend's status, or null when no answer came back.
  onFailure?: (status: number | null) => void
  to: string
  template: EmailTemplate
  variables: TemplateVariables
  // Same key within 24h never sends twice, so retries and duplicate webhooks are safe.
  idempotencyKey: string
  timeoutMs?: number
}

// Never throws: email is a side effect and must not fail the request that triggered it. Resolves to
// whether Resend accepted the email.
export const sendTemplateEmail = async ({
  onFailure,
  to,
  template,
  variables,
  idempotencyKey,
  timeoutMs,
}: TemplateEmail): Promise<boolean> => {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.EMAIL_FROM
  if (!apiKey || !from) {
    console.warn(`[Email] RESEND_API_KEY or EMAIL_FROM is not set; skipping "${template}".`)
    return false
  }

  try {
    const res = await fetch(RESEND_API_URL, {
      method: "POST",
      signal: timeoutMs ? AbortSignal.timeout(timeoutMs) : undefined,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: SITE_CONFIG.supportEmail,
        template: { id: template, variables },
      }),
    })
    if (!res.ok) {
      onFailure?.(res.status)
      console.error(`[Email] Resend responded ${res.status} for "${template}": ${await res.text()}`)
    }
    return res.ok
  } catch (err) {
    onFailure?.(null)
    console.error(`[Email] Failed to send "${template}":`, err)
    return false
  }
}
