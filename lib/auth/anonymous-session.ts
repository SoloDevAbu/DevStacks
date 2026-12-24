// Imported by worker.ts, which wrangler bundles outside Next.js, so only relative imports here.
import {
  SESSION_CHECK_PATH,
  SESSION_COOKIE_NAME_PART,
} from "../../constants/auth"
import type { FetchHandler } from "../cache/edge-cache"

const isAnonymousSessionCheck = (request: Request) =>
  request.method === "GET" &&
  !(request.headers.get("cookie") ?? "").includes(SESSION_COOKIE_NAME_PART) &&
  new URL(request.url).pathname === SESSION_CHECK_PATH

// Same body and cache headers as better-auth sends when there is no session cookie.
const anonymousSessionResponse = () =>
  new Response("null", {
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
      pragma: "no-cache",
      "x-content-type-options": "nosniff",
    },
  })

// Every page view asks who is signed in. Without a session cookie the answer is always "nobody", so
// the Worker gives it without running the app.
export const withAnonymousSession =
  <Env>(handler: FetchHandler<Env>): FetchHandler<Env> =>
  async (request, env, ctx) =>
    isAnonymousSessionCheck(request)
      ? anonymousSessionResponse()
      : handler(request, env, ctx)
