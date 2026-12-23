import assert from "node:assert/strict"
import { beforeEach, mock, test } from "node:test"
import { EMAIL_TEMPLATE, MODERATION_EMAIL_KIND } from "@/constants/email"
import { PLANS, TIER } from "@/constants/plans"
import { sendModerationEmail } from "@/lib/email/moderation"
import {
  sendPaidLaunchConfirmedEmail,
  sendSubmissionReceivedEmail,
} from "@/lib/email/submission"
import { shiftWeek, getCurrentWeek } from "@/utils/iso-weeks"

const weekFromNow = (weeks: number) => {
  const { year, week } = getCurrentWeek()
  return shiftWeek(year, week, weeks)
}

const soonerWeek = weekFromNow(2)
const booked = weekFromNow(5)

const listing = {
  id: "listing-1",
  itemType: "product" as const,
  slug: "acme",
  name: `<b>Acme</b> & "Co"`,
  tier: TIER.FREE as string,
  status: "pending",
  launchYear: booked.year,
  launchWeek: booked.week,
}
const approved = { ...listing, status: "approved" }
const to = "maker@example.test"

interface SentEmail {
  key: string
  to: string[]
  template: string
  variables: Record<string, string>
}

let requests: SentEmail[] = []
let answers: Array<number | "lost"> = []

process.env.RESEND_API_KEY = "test"
process.env.EMAIL_FROM = "LaunchNests <test@example.test>"
mock.method(console, "error", () => {})
mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
  const body = JSON.parse(String(init.body))
  requests.push({
    key: new Headers(init.headers).get("Idempotency-Key") ?? "",
    to: body.to,
    template: body.template.id,
    variables: body.template.variables,
  })
  const answer = answers.shift() ?? 200
  if (answer === "lost") throw new TypeError("fetch failed")
  return new Response("{}", { status: answer })
})

beforeEach(() => {
  requests = []
  answers = []
})

const templates = () => requests.map(({ template }) => template)

const submit = () => sendSubmissionReceivedEmail({ to, listing, soonerWeek })
const approve = () =>
  sendModerationEmail({
    to,
    kind: MODERATION_EMAIL_KIND.SUBMISSION_APPROVED,
    eventId: "event-1",
    listing: approved,
    soonerWeek,
  })

for (const [name, send, offerTemplate, usualTemplate, source] of [
  [
    "submission",
    submit,
    EMAIL_TEMPLATE.SUBMISSION_RECEIVED_FREE_SOONER,
    EMAIL_TEMPLATE.SUBMISSION_RECEIVED_FREE,
    "submission",
  ],
  [
    "approval",
    approve,
    EMAIL_TEMPLATE.SUBMISSION_APPROVED_SCHEDULED_SOONER,
    EMAIL_TEMPLATE.SUBMISSION_APPROVED_SCHEDULED,
    "approval",
  ],
] as const) {
  test(`${name}: the version with an offer is the only email`, async () => {
    await send()
    assert.deepEqual(templates(), [offerTemplate])
    assert.deepEqual(requests[0].to, [to])

    const { variables } = requests[0]
    assert.equal(variables.LISTING_NAME, listing.name)
    assert.equal(
      variables.LISTING_NAME_HTML,
      "&lt;b&gt;Acme&lt;/b&gt; &amp; &quot;Co&quot;"
    )
    assert.ok(variables.OFFER_PRICE.startsWith(PLANS[TIER.PREMIUM].price))
    assert.notEqual(variables.OFFER_DATES, variables.BOOKED_DATES)
    assert.ok(Object.values(variables).every((value) => value.length > 0))

    const url = new URL(variables.OFFER_URL)
    assert.deepEqual(Object.fromEntries(url.searchParams), {
      upgrade: "acme",
      utm_source: "launchnests",
      utm_medium: "email",
      utm_campaign: "launch_sooner",
      utm_content: source,
    })
    assert.ok(!JSON.stringify(variables).includes(to))
  })

  for (const status of [400, 404, 422, 429]) {
    test(`${name}: refused with ${status}, the usual email goes out under its own key`, async () => {
      answers = [status]
      await send()
      assert.deepEqual(templates(), [offerTemplate, usualTemplate])
      assert.notEqual(requests[0].key, requests[1].key)
    })
  }

  for (const unclear of ["lost", 500, 503] as const) {
    test(`${name}: after ${unclear}, the same email is sent once more under the same key, never a second one`, async () => {
      answers = [unclear]
      await send()
      assert.deepEqual(templates(), [offerTemplate, offerTemplate])
      assert.equal(requests[0].key, requests[1].key)

      for (const second of [unclear, "lost", 500, 409] as const) {
        requests = []
        answers = [unclear, second]
        await send()
        assert.deepEqual(templates(), [offerTemplate, offerTemplate])
      }

      requests = []
      answers = [unclear, 422]
      await send()
      assert.deepEqual(templates(), [offerTemplate, offerTemplate, usualTemplate])
    })
  }

  test(`${name}: a key that was already used sends nothing more`, async () => {
    answers = [409]
    await send()
    assert.deepEqual(templates(), [offerTemplate])
  })
}

test("without an offer, both emails are the usual ones with their old keys", async () => {
  await sendSubmissionReceivedEmail({ to, listing })
  await sendModerationEmail({
    to,
    kind: MODERATION_EMAIL_KIND.SUBMISSION_APPROVED,
    eventId: "event-1",
    listing: approved,
  })
  assert.deepEqual(
    requests.map(({ template, key }) => [template, key]),
    [
      [EMAIL_TEMPLATE.SUBMISSION_RECEIVED_FREE, "submission-received/listing-1/free"],
      [
        EMAIL_TEMPLATE.SUBMISSION_APPROVED_SCHEDULED,
        "moderation/submission_approved/event-1",
      ],
    ]
  )
})

test("paid, live, rejected and edit emails never carry the offer", async () => {
  await sendSubmissionReceivedEmail({
    to,
    listing: { ...listing, tier: TIER.PREMIUM },
    soonerWeek,
  })
  const past = weekFromNow(-1)
  await sendModerationEmail({
    to,
    kind: MODERATION_EMAIL_KIND.SUBMISSION_APPROVED,
    eventId: "event-2",
    listing: { ...approved, launchYear: past.year, launchWeek: past.week },
    soonerWeek,
  })
  for (const kind of [
    MODERATION_EMAIL_KIND.SUBMISSION_REJECTED,
    MODERATION_EMAIL_KIND.EDIT_APPROVED,
    MODERATION_EMAIL_KIND.EDIT_REJECTED,
  ]) {
    await sendModerationEmail({ to, kind, eventId: "event-3", listing: approved, soonerWeek })
  }
  assert.deepEqual(templates(), [
    EMAIL_TEMPLATE.SUBMISSION_RECEIVED,
    EMAIL_TEMPLATE.SUBMISSION_APPROVED_LIVE,
    EMAIL_TEMPLATE.SUBMISSION_REJECTED,
    EMAIL_TEMPLATE.EDIT_APPROVED,
    EMAIL_TEMPLATE.EDIT_REJECTED,
  ])
  assert.ok(requests.every(({ variables }) => !("OFFER_URL" in variables)))
})

test("the paid confirmation names the plan and the date, with the name escaped", async () => {
  await sendPaidLaunchConfirmedEmail({
    to,
    listing: { ...approved, tier: TIER.PREMIUM },
  })
  assert.deepEqual(templates(), [EMAIL_TEMPLATE.PAID_LAUNCH_CONFIRMED])
  const { variables } = requests[0]
  assert.equal(variables.PLAN_NAME, PLANS[TIER.PREMIUM].name)
  assert.match(variables.GO_LIVE_AT, /^Monday, .* at 00:00 UTC$/)
  assert.ok(!variables.LISTING_NAME_HTML.includes("<"))
})
