import assert from "node:assert/strict"
import test from "node:test"
import postgres from "postgres"
import {
  describeDatabase,
  describeError,
  getHiddenReasons,
  parseCatalogToolsArgs,
} from "@/scripts/lib/catalog-tools-cli"

const SECRET = "s3cretPass"
const NOW = new Date("2026-12-22T00:00:00Z")

test("catalog script reads the documented arguments", () => {
  assert.deepEqual(parseCatalogToolsArgs([]), { isApply: false, slugs: null })
  assert.deepEqual(parseCatalogToolsArgs(["--slug=traefik"]), {
    isApply: false,
    slugs: ["traefik"],
  })
  assert.deepEqual(
    parseCatalogToolsArgs(["--slug", "traefik, nginx", "--apply"]),
    { isApply: true, slugs: ["traefik", "nginx"] }
  )
})

for (const argv of [
  ["--slug="],
  ["--slug"],
  ["--slug", "--apply"],
  ["--slug=", "traefik", "--apply"],
  ["--slug=traefik,"],
  ["--slugs=traefik", "--apply"],
  ["--aply"],
  ["traefik"],
]) {
  test(`catalog script refuses "${argv.join(" ")}"`, () => {
    assert.throws(() => parseCatalogToolsArgs(argv))
  })
}

test("a refused argument is never echoed with its value", () => {
  const url = `postgresql://postgres:${SECRET}@example.com/postgres`
  for (const arg of [url, `--url=${url}`]) {
    assert.throws(
      () => parseCatalogToolsArgs([arg]),
      (error: Error) => !error.message.includes(SECRET)
    )
  }
})

test("the database line names the Supabase project, never the password", () => {
  const pooler = describeDatabase(
    `postgresql://postgres.abcdefghijklmnopqrst:${SECRET}@aws-0-eu-west-1.pooler.supabase.com:6543/postgres?pgbouncer=true`
  )
  assert.deepEqual(pooler, {
    address: "aws-0-eu-west-1.pooler.supabase.com:6543/postgres",
    projectRef: "abcdefghijklmnopqrst",
  })
  assert.equal(
    describeDatabase(
      `postgresql://postgres:${SECRET}@db.abcdefghijklmnopqrst.supabase.co:5432/postgres`
    )?.projectRef,
    "abcdefghijklmnopqrst"
  )
  assert.deepEqual(
    describeDatabase(`postgresql://postgres:${SECRET}@127.0.0.1:55432/local`),
    { address: "127.0.0.1:55432/local", projectRef: null }
  )
})

test("an address that would leak part of the password is refused", () => {
  for (const password of ["12/secret", "12?secret", "12#secret", "ab/secret"]) {
    assert.equal(
      describeDatabase(`postgresql://postgres.ref:${password}@host/postgres`),
      null,
      password
    )
  }
  assert.equal(describeDatabase("not a url"), null)
})

const withPassword = (password: string) =>
  `postgresql://postgres.ref:${password}@127.0.0.1:1/postgres`

const UNSAFE_PASSWORDS = [
  "SEC@RET",
  "SEC:RET",
  "SEC/RET",
  "SEC,RET",
  "SEC#RET",
  "SEC%RET",
  "SEC@R:ET,x",
  "a@SEC/RET?x",
  "a@SEC/RET#x",
  "@:/,#%SEC",
]

for (const password of UNSAFE_PASSWORDS) {
  test(`nothing printed contains the password "${password}"`, () => {
    const url = withPassword(password)
    const printed = [JSON.stringify(describeDatabase(url))]
    // Creating a client parses the address without connecting.
    try {
      postgres(url)
    } catch (error) {
      printed.push(describeError(error))
    }
    assert.doesNotMatch(printed.join("\n"), /SEC|RET|R:ET/i)
  })

  test(`the password "${password}" works once percent-encoded`, () => {
    const url = withPassword(encodeURIComponent(password))
    assert.equal(describeDatabase(url)?.address, "127.0.0.1:1/postgres")
    assert.equal(postgres(url).options.pass, password)
  })
}

test("an address with more than one @ is refused", () => {
  for (const password of ["SEC@RET", "SEC@R:ET,x", "a@SEC/RET?x"]) {
    assert.equal(describeDatabase(withPassword(password)), null, password)
  }
})

test("errors keep their code and cause but lose any address", () => {
  const url = withPassword("SEC RET")
  const invalid = Object.assign(new TypeError("Invalid URL"), {
    code: "ERR_INVALID_URL",
    input: url,
  })
  assert.equal(
    describeError(invalid),
    "TypeError (ERR_INVALID_URL): Invalid URL"
  )
  assert.equal(
    describeError(new Error(`Cannot reach ${url}`, { cause: invalid })),
    "Error: Cannot reach [address removed]\n  Caused by TypeError (ERR_INVALID_URL): Invalid URL"
  )
  assert.equal(describeError(url), "Unknown error")
})

test("existing rows report why their page returns 404", () => {
  const live = {
    slug: "traefik",
    status: "approved",
    isDeleted: false,
    launchYear: 2026,
    launchWeek: 39,
  }
  assert.deepEqual(getHiddenReasons(live, NOW), [])
  assert.deepEqual(
    getHiddenReasons({ ...live, launchYear: null, launchWeek: null }, NOW),
    []
  )
  for (const status of ["pending", "rejected"]) {
    assert.deepEqual(getHiddenReasons({ ...live, status }, NOW), [
      `status ${status}`,
    ])
  }
  assert.deepEqual(getHiddenReasons({ ...live, isDeleted: true }, NOW), [
    "deleted",
  ])
  assert.deepEqual(
    getHiddenReasons({ ...live, launchYear: 2027, launchWeek: 3 }, NOW),
    ["launches in 2027 week 3"]
  )
})
