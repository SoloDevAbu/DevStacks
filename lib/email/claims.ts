import { RESEND_API_URL } from "@/constants/email"
import { CLAIM_REASON_LABEL, type ClaimReason } from "@/constants/claims"
import { ROUTES } from "@/constants/routes"
import { SITE_CONFIG } from "@/constants/site"
import { escapeHtml } from "@/lib/email/send"

const getAdminEmails = (): string[] =>
  (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean)

const sanitizeSubjectPart = (value: string) =>
  value.replace(/[\r\n]+/g, " ").trim()

export const sendListingClaimAdminAlert = async ({
  claimId,
  listingName,
  itemType,
  websiteUrl,
  reporterEmail,
  reporterAccountEmail,
  reason,
  proofDetails,
}: {
  claimId: string
  listingName: string
  itemType: "product" | "tool"
  websiteUrl: string
  reporterEmail: string
  reporterAccountEmail?: string | null
  reason: ClaimReason
  proofDetails: string
}) => {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.EMAIL_FROM
  const admins = getAdminEmails()

  if (!apiKey || !from || admins.length === 0) {
    console.warn("[Email] Skipping claim admin alert: Resend or ADMIN_EMAILS not configured.")
    return
  }

  const reasonLabel = CLAIM_REASON_LABEL[reason] ?? reason
  const queueUrl = `${SITE_CONFIG.url}${ROUTES.ADMIN_CLAIMS}`
  const safeSubjectName = sanitizeSubjectPart(listingName)
  const safeSubjectUrl = sanitizeSubjectPart(websiteUrl)
  const accountMismatch =
    Boolean(reporterAccountEmail) &&
    reporterAccountEmail!.trim().toLowerCase() !== reporterEmail.trim().toLowerCase()

  try {
    const res = await fetch(RESEND_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `listing-claim-alert/${claimId}`,
      },
      body: JSON.stringify({
        from,
        to: admins,
        subject: `[Claim / Flag] ${safeSubjectName} (${safeSubjectUrl})`,
        html: `
          <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;color:#0f172a;line-height:1.5;">
            <h2 style="margin:0 0 12px;">New Listing Claim / Issue Report</h2>
            <p style="margin:0 0 12px;">A visitor or maker submitted a claim/flag for an existing listing on ${escapeHtml(SITE_CONFIG.name)}.</p>
            <table style="border-collapse:collapse;width:100%;margin-bottom:16px;">
              <tr><td style="padding:6px 8px;border:1px solid #e2e8f0;font-weight:bold;">Listing</td><td style="padding:6px 8px;border:1px solid #e2e8f0;">${escapeHtml(listingName)} (${escapeHtml(itemType)})</td></tr>
              <tr><td style="padding:6px 8px;border:1px solid #e2e8f0;font-weight:bold;">Website URL</td><td style="padding:6px 8px;border:1px solid #e2e8f0;">${escapeHtml(websiteUrl)}</td></tr>
              <tr><td style="padding:6px 8px;border:1px solid #e2e8f0;font-weight:bold;">Reason</td><td style="padding:6px 8px;border:1px solid #e2e8f0;">${escapeHtml(reasonLabel)}</td></tr>
              <tr><td style="padding:6px 8px;border:1px solid #e2e8f0;font-weight:bold;">Contact Email (unverified)</td><td style="padding:6px 8px;border:1px solid #e2e8f0;">${escapeHtml(reporterEmail)}</td></tr>
              <tr><td style="padding:6px 8px;border:1px solid #e2e8f0;font-weight:bold;">Signed-in Google Account</td><td style="padding:6px 8px;border:1px solid #e2e8f0;">${escapeHtml(reporterAccountEmail || "Not signed in")}${accountMismatch ? " (DIFFERS FROM CONTACT EMAIL)" : ""}</td></tr>
            </table>
            <p style="margin:0 0 6px;font-weight:bold;">Details / Proof:</p>
            <p style="margin:0 0 16px;padding:10px;background:#f8fafc;border:1px solid #e2e8f0;white-space:pre-wrap;">${escapeHtml(proofDetails)}</p>
            <a href="${escapeHtml(queueUrl)}" style="display:inline-block;padding:10px 16px;background:#0f172a;color:#ffffff;text-decoration:none;font-weight:bold;">Review in Admin Claims Queue</a>
          </div>
        `,
      }),
    })

    if (!res.ok) {
      console.error(`[Email] Failed claim alert (${res.status}): ${await res.text()}`)
    }
  } catch (err) {
    console.error("[Email] Failed claim admin alert:", err)
  }
}
