import { normalizeCanonicalUrl } from "@/utils/urls"

export const normalizeUrl = (rawUrl: string): string =>
  normalizeCanonicalUrl(rawUrl)

const MAX_REDIRECTS = 3

const isPrivateIpv4 = (ip: string): boolean => {
  const ipv4Match = ip.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (!ipv4Match) return false

  const octets = ipv4Match.slice(1).map((part) => parseInt(part, 10))
  if (octets.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true

  const [a, b, c] = octets
  // 127.0.0.0/8 (Loopback)
  if (a === 127) return true
  // 10.0.0.0/8 (Private network)
  if (a === 10) return true
  // 172.16.0.0/12 (Private network: 172.16 - 172.31)
  if (a === 172 && b >= 16 && b <= 31) return true
  // 192.168.0.0/16 (Private network)
  if (a === 192 && b === 168) return true
  // 169.254.0.0/16 (Link-local / Cloud metadata)
  if (a === 169 && b === 254) return true
  // 0.0.0.0/8
  if (a === 0) return true
  // 100.64.0.0/10 (CGNAT)
  if (a === 100 && b >= 64 && b <= 127) return true
  // 198.18.0.0/15 (Benchmarking)
  if (a === 198 && (b === 18 || b === 19)) return true
  // 192.0.2.0/24 (TEST-NET-1)
  if (a === 192 && b === 0 && c === 2) return true
  // 224.0.0.0/4 (Multicast) & 240.0.0.0/4 (Reserved / Broadcast)
  if (a >= 224) return true

  return false
}

const isPrivateIp = (rawHostname: string): boolean => {
  const hostname = rawHostname.toLowerCase().replace(/^\[|\]$/g, "")

  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    hostname === "0.0.0.0" ||
    hostname === "::" ||
    hostname === "::1"
  ) {
    return true
  }

  // Numeric-only hostnames (decimal IPv4 obfuscation like 2130706433) or hex literals
  if (/^\d+$/.test(hostname) || /^0x[0-9a-f]+$/i.test(hostname)) {
    return true
  }

  if (isPrivateIpv4(hostname)) return true

  // IPv6 private, link-local, ULA, multicast, and IPv4-mapped addresses
  if (hostname.includes(":")) {
    if (
      hostname.startsWith("fc") ||
      hostname.startsWith("fd") ||
      hostname.startsWith("fe8") ||
      hostname.startsWith("fe9") ||
      hostname.startsWith("fea") ||
      hostname.startsWith("feb") ||
      hostname.startsWith("ff") ||
      hostname === "::" ||
      hostname === "::1"
    ) {
      return true
    }

    // IPv4-mapped IPv6 e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1
    if (hostname.startsWith("::ffff:")) {
      const mapped = hostname.slice("::ffff:".length)
      if (isPrivateIpv4(mapped)) return true
      const hexParts = mapped.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/)
      if (hexParts) {
        const hi = parseInt(hexParts[1], 16)
        const lo = parseInt(hexParts[2], 16)
        const ipv4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`
        if (isPrivateIpv4(ipv4)) return true
      }
      return true
    }
  }

  return false
}

export const isSafeUrl = (
  urlStr: string
): { safe: boolean; reason?: string } => {
  const trimmed = urlStr.trim()
  if (!trimmed.startsWith("https://")) {
    return {
      safe: false,
      reason: "Only secure HTTPS URLs (starting with https://) are supported.",
    }
  }

  try {
    const parsed = new URL(trimmed)

    if (parsed.protocol !== "https:") {
      return {
        safe: false,
        reason: "Only secure HTTPS URLs (starting with https://) are supported.",
      }
    }

    if (parsed.username || parsed.password) {
      return {
        safe: false,
        reason: "URLs with embedded credentials are not supported.",
      }
    }

    if (parsed.port && parsed.port !== "443") {
      return {
        safe: false,
        reason: "Non-standard ports are not supported.",
      }
    }

    if (isPrivateIp(parsed.hostname)) {
      return {
        safe: false,
        reason: "Access to private, local, or loopback addresses is prohibited.",
      }
    }

    if (
      !parsed.hostname ||
      !parsed.hostname.includes(".") ||
      parsed.hostname.endsWith(".")
    ) {
      return {
        safe: false,
        reason:
          "Invalid domain name. Please provide a complete domain (e.g. https://yourproduct.com).",
      }
    }

    return { safe: true }
  } catch {
    return { safe: false, reason: "Invalid URL format." }
  }
}

export const fetchHtmlSafely = async (
  normalizedUrl: string,
  timeoutMs = 6000
): Promise<{ html: string; status: number }> => {
  let currentUrl = normalizedUrl
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    let response: Response | null = null

    for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
      const safety = isSafeUrl(currentUrl)
      if (!safety.safe) {
        throw new Error(safety.reason || "Unsafe URL blocked.")
      }

      const res = await fetch(currentUrl, {
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (compatible; LaunchNestsBot/1.0; +https://launchnests.com)",
          Accept:
            "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.9",
        },
        redirect: "manual",
      })

      const location = res.headers.get("location")
      if (res.status >= 300 && res.status < 400 && location) {
        await res.body?.cancel().catch(() => undefined)
        if (hop === MAX_REDIRECTS) {
          throw new Error("Website redirected too many times.")
        }
        currentUrl = new URL(location, currentUrl).toString()
        continue
      }

      response = res
      break
    }

    if (!response) {
      throw new Error("Website redirected too many times.")
    }

    if (!response.ok) {
      throw new Error(
        `Website returned error: HTTP ${response.status} (${response.statusText})`
      )
    }

    const contentType = response.headers.get("content-type") || ""
    if (
      !contentType.includes("text/html") &&
      !contentType.includes("text/plain") &&
      !contentType.includes("application/xhtml+xml")
    ) {
      throw new Error("Target URL is not an HTML webpage.")
    }

    // Read max 1MB to prevent memory exhaustion
    const reader = response.body?.getReader()
    if (!reader) {
      const text = await response.text()
      return { html: text.slice(0, 1_000_000), status: response.status }
    }

    const chunks: Uint8Array[] = []
    let totalBytes = 0
    const maxBytes = 1_000_000

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (value) {
        const remaining = maxBytes - totalBytes
        if (value.length >= remaining) {
          chunks.push(value.subarray(0, remaining))
          totalBytes += remaining
          await reader.cancel().catch(() => undefined)
          break
        }
        totalBytes += value.length
        chunks.push(value)
      }
    }

    const decoder = new TextDecoder("utf-8")
    const combined = new Uint8Array(totalBytes)
    let offset = 0
    for (const chunk of chunks) {
      combined.set(chunk, offset)
      offset += chunk.length
    }

    return { html: decoder.decode(combined), status: response.status }
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("Connection to website timed out after 6 seconds.")
    }
    if (err instanceof Error) {
      const msg = err.message.toLowerCase()
      if (msg.includes("fetch failed") || msg.includes("enotfound") || msg.includes("econnrefused")) {
        throw new Error("Unable to reach website. Please verify the domain is online and accessible.")
      }
      throw err
    }
    throw new Error("Failed to connect to the provided URL.")
  } finally {
    clearTimeout(timer)
  }
}

