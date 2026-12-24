import test from "node:test"
import assert from "node:assert/strict"
import { betterAuth } from "better-auth"
import { memoryAdapter } from "better-auth/adapters/memory"
import { getCookies } from "better-auth/cookies"
import { SESSION_CHECK_PATH, SESSION_COOKIE_NAME_PART } from "@/constants/auth"
import { withAnonymousSession } from "@/lib/auth/anonymous-session"

const ORIGIN = "https://www.launchnests.com"
const APP_ANSWER = "answered by the app"

const send = async (path: string, init?: RequestInit) => {
  const handler = withAnonymousSession<undefined>(
    async () => new Response(APP_ANSWER)
  )
  const response = await handler(
    new Request(`${ORIGIN}${path}`, init),
    undefined,
    {
      waitUntil: () => undefined,
    }
  )
  return { response, body: await response.text() }
}

for (const [name, cookie] of [
  ["no cookies", undefined],
  ["unrelated cookies", "_ga=GA1.1.1; theme=dark"],
  ["only a leftover session copy", "__Secure-better-auth.session_data=abc"],
] as const) {
  test(`a session check with ${name} is answered with null`, async () => {
    const { response, body } = await send(SESSION_CHECK_PATH, {
      headers: cookie ? { cookie } : {},
    })
    assert.equal(response.status, 200)
    assert.equal(body, "null")
    assert.equal(response.headers.get("content-type"), "application/json")
    assert.equal(response.headers.get("cache-control"), "no-store")
  })
}

for (const useSecureCookies of [true, false]) {
  test(`better-auth's own cookie reaches the app (secure: ${useSecureCookies})`, async () => {
    const { name } = getCookies({ advanced: { useSecureCookies } }).sessionToken
    assert.equal(name.startsWith("__Secure-"), useSecureCookies)
    assert.ok(name.includes(SESSION_COOKIE_NAME_PART))

    const { body } = await send(SESSION_CHECK_PATH, {
      headers: { cookie: `_ga=1; ${name}=token.signature; theme=dark` },
    })
    assert.equal(body, APP_ANSWER)
  })
}

test("every other request reaches the app", async () => {
  for (const [path, method] of [
    [SESSION_CHECK_PATH, "POST"],
    ["/api/auth/sign-in/social", "POST"],
    ["/api/auth/callback/google?code=1", "GET"],
    [`${SESSION_CHECK_PATH}/other`, "GET"],
    ["/", "GET"],
  ]) {
    const { body } = await send(path, { method })
    assert.equal(body, APP_ANSWER, `${method} ${path}`)
  }
})

for (const origin of [ORIGIN, "http://localhost:3000"]) {
  test(`a signed-in user on ${origin} stays signed in`, async () => {
    const auth = betterAuth({
      database: memoryAdapter({
        user: [],
        session: [],
        account: [],
        verification: [],
      }),
      baseURL: origin,
      secret: "test-secret-that-is-only-used-in-this-test",
      emailAndPassword: { enabled: true },
      session: { cookieCache: { enabled: true } },
    })
    const handler = withAnonymousSession<undefined>((request) =>
      auth.handler(request)
    )
    const call = (path: string, init?: RequestInit) =>
      handler(new Request(`${origin}${path}`, init), undefined, {
        waitUntil: () => undefined,
      })

    const signedUp = await call("/api/auth/sign-up/email", {
      method: "POST",
      headers: { "content-type": "application/json", origin },
      body: JSON.stringify({
        name: "Test Maker",
        email: "maker@example.com",
        password: "only-for-this-test",
      }),
    })
    assert.equal(signedUp.status, 200)

    const cookie = signedUp.headers
      .getSetCookie()
      .map((value) => value.split(";")[0])
      .join("; ")
    const signedIn = await call(SESSION_CHECK_PATH, { headers: { cookie } })
    const session = (await signedIn.json()) as { user: { email: string } }
    assert.equal(session.user.email, "maker@example.com")

    const signedOut = await auth.handler(
      new Request(`${origin}${SESSION_CHECK_PATH}`)
    )
    assert.equal(await signedOut.text(), "null")
  })
}
