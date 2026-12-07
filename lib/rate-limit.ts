import { isIP } from "node:net"
import type { NextRequest } from "next/server"

const parseValidIp = (candidate?: string | null): string | null => {
  const trimmed = candidate?.trim()
  if (!trimmed || trimmed.length > 64) return null
  return isIP(trimmed) !== 0 ? trimmed : null
}

export const getClientIp = (request: NextRequest): string => {
  const cfIp = parseValidIp(request.headers.get("cf-connecting-ip"))
  if (cfIp) return cfIp

  const forwardedFirst = request.headers
    .get("x-forwarded-for")
    ?.split(",")[0]
  const forwardedIp = parseValidIp(forwardedFirst)
  if (forwardedIp) return forwardedIp

  const realIp = parseValidIp(request.headers.get("x-real-ip"))
  if (realIp) return realIp

  return "unknown"
}
