export const SESSION_CHECK_PATH = "/api/auth/get-session"

// Part of the name of better-auth's session cookie, with or without its "__Secure-" prefix. Matching
// only this part means an unknown variant reaches better-auth instead of signing somebody out.
export const SESSION_COOKIE_NAME_PART = "session_token"
