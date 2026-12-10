import * as cheerio from "cheerio"
import { DOFOLLOW_CHECKER_CONFIG, DOFOLLOW_CHECKS } from "@/constants/free-tools"
import { createCheckBuilder } from "@/lib/free-tools/checks"
import { fetchPublicResource } from "@/lib/free-tools/safe-fetch"
import {
  isUnfollowedRel,
  normalizeHost,
  pageBlocksLinks,
  resolveHref,
} from "@/lib/links/html-links"
import type {
  DofollowCheckerReport,
  DofollowLinkEntry,
  FreeToolCheckResult,
} from "@/types/free-tools"

const check = createCheckBuilder(DOFOLLOW_CHECKS)

const BLOCKED_STATUSES = new Set([401, 403, 429])

const trimSlash = (path: string) => path.replace(/\/+$/, "")

const matchesTargetUrl = (hrefUrl: URL, targetUrl: URL | null) => {
  if (!targetUrl) return false
  const hostMatch =
    normalizeHost(hrefUrl.hostname) === normalizeHost(targetUrl.hostname)
  if (!hostMatch) return false
  const targetPath = trimSlash(targetUrl.pathname)
  if (!targetPath) return true
  return trimSlash(hrefUrl.pathname).startsWith(targetPath)
}

const formatAnchorText = (raw: string) => {
  const clean = raw.replace(/\s+/g, " ").trim()
  if (!clean) return "(no anchor text)"
  return clean.length > DOFOLLOW_CHECKER_CONFIG.MAX_ANCHOR_TEXT_CHARS
    ? `${clean.slice(0, DOFOLLOW_CHECKER_CONFIG.MAX_ANCHOR_TEXT_CHARS - 1)}…`
    : clean
}

export type DofollowCheckOutcome =
  | { kind: "ok"; report: DofollowCheckerReport }
  | { kind: "error"; status: number; message: string }

export const runDofollowCheck = async (
  pageUrl: URL,
  targetUrl: URL | null = null
): Promise<DofollowCheckOutcome> => {
  const resource = await fetchPublicResource(
    pageUrl.toString(),
    "text/html,application/xhtml+xml,*/*;q=0.8"
  )

  if (!resource) {
    return {
      kind: "error",
      status: 422,
      message:
        "We could not reach that website. Check the address and try again.",
    }
  }

  if (
    resource.cfMitigated ||
    BLOCKED_STATUSES.has(resource.status) ||
    (resource.status === 503 &&
      resource.body.toLowerCase().includes("just a moment"))
  ) {
    return {
      kind: "error",
      status: 422,
      message: DOFOLLOW_CHECKER_CONFIG.BLOCKED_BY_SITE,
    }
  }

  if (resource.status < 200 || resource.status >= 400) {
    return {
      kind: "error",
      status: 422,
      message: `The page returned HTTP ${resource.status}.`,
    }
  }

  if (
    resource.contentType &&
    !resource.contentType.toLowerCase().includes("html") &&
    !resource.body.includes("<a")
  ) {
    return {
      kind: "error",
      status: 422,
      message: DOFOLLOW_CHECKER_CONFIG.NOT_HTML,
    }
  }

  const finalPageUrl = new URL(resource.finalUrl)
  const pageHost = normalizeHost(finalPageUrl.hostname)
  const $ = cheerio.load(resource.body)

  const metaRobots = $('meta[name="robots" i]').attr("content")?.trim() || null
  const directiveParts = [
    metaRobots ? `meta robots: "${metaRobots}"` : null,
    resource.xRobotsTag ? `X-Robots-Tag: "${resource.xRobotsTag}"` : null,
  ].filter(Boolean)
  const pageRobotsDirective =
    directiveParts.length > 0 ? directiveParts.join(" · ") : null
  const blocksAllLinks = pageBlocksLinks($, resource.xRobotsTag)

  const seen = new Set<string>()
  const externalLinks: DofollowLinkEntry[] = []

  $("a[href]").each((_, element) => {
    const rawHref = $(element).attr("href")?.trim()
    if (!rawHref || rawHref.startsWith("#")) return

    const resolved = resolveHref(rawHref, finalPageUrl)
    if (!resolved || !/^https?:$/i.test(resolved.protocol)) return

    const linkHost = normalizeHost(resolved.hostname)
    if (linkHost === pageHost) return

    const rel = $(element).attr("rel")?.trim() || null
    const anchorText = formatAnchorText($(element).text())
    const dedupeKey = `${resolved.href}::${rel ?? ""}`
    if (seen.has(dedupeKey)) return
    seen.add(dedupeKey)

    const isDofollow = !blocksAllLinks && !isUnfollowedRel(rel)
    const matchesTarget = matchesTargetUrl(resolved, targetUrl)

    externalLinks.push({
      href: resolved.href,
      anchorText,
      rel,
      isDofollow,
      matchesTarget,
    })
  })

  const dofollowCount = externalLinks.filter((l) => l.isDofollow).length
  const nofollowCount = externalLinks.length - dofollowCount
  const matchingLinks = externalLinks.filter((l) => l.matchesTarget)
  const matchingDofollowCount = matchingLinks.filter((l) => l.isDofollow).length

  const checks: FreeToolCheckResult[] = [
    check(
      "REACHABLE",
      "pass",
      `Loaded ${finalPageUrl.href} (HTTP ${resource.status}).`
    ),
    blocksAllLinks
      ? check(
          "PAGE_ROBOTS",
          "fail",
          `Page-level robots directive blocks link following (${pageRobotsDirective}). Every link on this page is treated as nofollow.`
        )
      : check(
          "PAGE_ROBOTS",
          "pass",
          pageRobotsDirective
            ? `Page robots directives (${pageRobotsDirective}) allow link following.`
            : "No page-level nofollow or noindex directive found."
        ),
  ]

  if (targetUrl) {
    if (matchingLinks.length === 0) {
      checks.push(
        check(
          "TARGET_LINK",
          "fail",
          `No link pointing to ${normalizeHost(targetUrl.hostname)} was found in the initial HTML.`
        )
      )
    } else if (matchingDofollowCount > 0) {
      checks.push(
        check(
          "TARGET_LINK",
          "pass",
          `Found ${matchingDofollowCount} dofollow link${matchingDofollowCount === 1 ? "" : "s"} to ${normalizeHost(targetUrl.hostname)}.`
        )
      )
    } else {
      const sampleRel = matchingLinks[0]?.rel
      checks.push(
        check(
          "TARGET_LINK",
          "warn",
          `Found ${matchingLinks.length} link${matchingLinks.length === 1 ? "" : "s"} to ${normalizeHost(targetUrl.hostname)}, but ${blocksAllLinks ? "page-level robots directives block following" : `marked rel="${sampleRel ?? "nofollow"}"`}.`
        )
      )
    }
  }

  checks.push(
    externalLinks.length > 0
      ? check(
          "EXTERNAL_LINKS",
          dofollowCount > 0 ? "pass" : "warn",
          `Inspected ${externalLinks.length} unique external link${externalLinks.length === 1 ? "" : "s"}: ${dofollowCount} dofollow, ${nofollowCount} nofollow/ugc/sponsored.`
        )
      : check(
          "EXTERNAL_LINKS",
          "warn",
          "No external HTTP/HTTPS links were found in the server-rendered HTML."
        )
  )

  const prioritizedLinks = targetUrl
    ? [
        ...matchingLinks,
        ...externalLinks.filter((link) => !link.matchesTarget),
      ]
    : externalLinks

  return {
    kind: "ok",
    report: {
      url: finalPageUrl.href,
      targetDomain: targetUrl ? normalizeHost(targetUrl.hostname) : null,
      pageBlocksLinks: blocksAllLinks,
      pageRobotsDirective,
      summary: {
        totalExternalLinks: externalLinks.length,
        dofollowCount,
        nofollowCount,
        matchingLinksCount: matchingLinks.length,
        matchingDofollowCount,
      },
      checks,
      links: prioritizedLinks.slice(0, DOFOLLOW_CHECKER_CONFIG.MAX_LINKS_RETURNED),
      checkedAt: new Date().toISOString(),
    },
  }
}
