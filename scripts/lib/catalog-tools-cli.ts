import { isApprovedListing, hasLaunched } from "../../lib/catalog/visibility"

export interface CatalogToolsArgs {
  isApply: boolean
  // Null when no --slug was given, which means every tool in the script's list.
  slugs: string[] | null
}

export interface ExistingRow {
  slug: string
  status: string
  isDeleted: boolean | null
  launchYear: number | null
  launchWeek: number | null
}

const APPLY_FLAG = "--apply"
const SLUG_FLAG = "--slug"

const parseSlugList = (value: string | undefined): string[] => {
  const slugs = (value ?? "").split(",").map((slug) => slug.trim())
  if (slugs.some((slug) => !slug || slug.startsWith("-"))) {
    throw new Error(`${SLUG_FLAG} needs a value, such as ${SLUG_FLAG}=traefik.`)
  }
  return slugs
}

// Never echoes a value: it could be a pasted connection string.
const nameArgument = (arg: string) =>
  arg.startsWith("--")
    ? `argument "${arg.split("=")[0]}"`
    : "value without a flag"

// Anything unexpected stops the run: a typing mistake must never fall back to the whole list.
export const parseCatalogToolsArgs = (
  argv: readonly string[]
): CatalogToolsArgs => {
  const slugs: string[] = []
  let isApply = false

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === APPLY_FLAG) {
      isApply = true
    } else if (arg.startsWith(`${SLUG_FLAG}=`)) {
      slugs.push(...parseSlugList(arg.slice(SLUG_FLAG.length + 1)))
    } else if (arg === SLUG_FLAG) {
      slugs.push(...parseSlugList(argv[++i]))
    } else {
      throw new Error(
        `Unknown ${nameArgument(arg)}. Use ${SLUG_FLAG}=<slug>[,<slug>] and ${APPLY_FLAG}.`
      )
    }
  }

  return { isApply, slugs: slugs.length > 0 ? [...new Set(slugs)] : null }
}

const PROJECT_REF = /^[a-z0-9]+$/

const getSupabaseProjectRef = ({ hostname, username }: URL): string | null => {
  const directHost = /^db\.([a-z0-9]+)\.supabase\.co$/.exec(hostname)
  if (directHost) return directHost[1]
  if (!hostname.endsWith(".pooler.supabase.com")) return null
  // Pooler hosts are shared by a whole region, so only "postgres.<project>" names the project.
  const ref = decodeURIComponent(username).split(".").at(-1) ?? ""
  return username.includes(".") && PROJECT_REF.test(ref) ? ref : null
}

export interface DatabaseTarget {
  address: string
  projectRef: string | null
}

// Returns null when the address can't be read safely. An unescaped "/", "?" or "#" in a password moves
// part of it into the host, port or path. With a second "@", this parser and the postgres client also
// disagree on where the password ends.
export const describeDatabase = (raw: string): DatabaseTarget | null => {
  if (raw.split("@").length > 2) return null
  try {
    const parsed = new URL(raw)
    if (!parsed.username || !/^\/[\w-]+$/.test(parsed.pathname)) return null
    return {
      address: `${parsed.hostname}:${parsed.port || "5432"}${parsed.pathname}`,
      projectRef: getSupabaseProjectRef(parsed),
    }
  } catch {
    return null
  }
}

const URL_TO_END = /[a-z][a-z\d+.-]*:\/\/[\s\S]*/gi

// Never print an error object from the database client: Node's ERR_INVALID_URL carries the whole
// address in `input`. Drizzle keeps the real reason in `cause`, so that is described as well.
export const describeError = (error: unknown): string => {
  if (!(error instanceof Error)) return "Unknown error"
  const code = "code" in error && error.code ? ` (${error.code})` : ""
  const message = error.message.replace(URL_TO_END, "[address removed]")
  const cause = error.cause ? `\n  Caused by ${describeError(error.cause)}` : ""
  return `${error.name}${code}: ${message}${cause}`
}

// Every reason an existing row's page returns 404. Empty means the page is public.
export const getHiddenReasons = (
  row: ExistingRow,
  now: Date = new Date()
): string[] =>
  [
    !isApprovedListing({ ...row, isDeleted: false }) && `status ${row.status}`,
    row.isDeleted && "deleted",
    !hasLaunched(row, now) &&
      `launches in ${row.launchYear} week ${row.launchWeek}`,
  ].filter((reason): reason is string => Boolean(reason))
