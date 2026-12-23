import test from "node:test"
import assert from "node:assert/strict"
import { getRelatedProducts } from "@/db/queries/products/get"
import { getRelatedTools } from "@/db/queries/tools/get"
import {
  buildDerivedToolFaqs,
  buildToolQuickAnswer,
} from "@/utils/tools/derived-faqs"
import { PRICING } from "@/constants/plans"
import { installFakeDb } from "./helpers/fake-db"

const CATEGORY_ID = "00000000-0000-4000-8000-0000000000aa"
const CURRENT_ID = "00000000-0000-4000-8000-000000000001"

const getOrderBy = (sql: string) => sql.match(/order by (.*?) limit/)?.[1]

test("related listings rotate by id instead of always showing the most liked", async () => {
  const toolQueries = installFakeDb()
  await getRelatedTools(CATEGORY_ID, CURRENT_ID)
  assert.match(
    getOrderBy(toolQueries[0].sql) ?? "",
    /^"tools"\."id" > \$\d+ desc, "tools"\."id" asc$/
  )

  const productQueries = installFakeDb()
  await getRelatedProducts(CATEGORY_ID, CURRENT_ID)
  assert.match(
    getOrderBy(productQueries[0].sql) ?? "",
    /^"products"\."id" > \$\d+ desc, "products"\."id" asc$/
  )
})

test("alternatives pages keep the vote order", async () => {
  const queries = installFakeDb()
  await getRelatedTools(CATEGORY_ID, CURRENT_ID, 20, { byVotes: true })
  assert.equal(getOrderBy(queries[0].sql), '"tools"."upvotes_count" desc')
})

const faqInput = {
  name: "Acme",
  slug: "acme",
  pricing: PRICING.FREE,
  isOpenSource: false,
  alternativeNames: ["One", "Two"],
  builtWithNames: [],
  hasBuiltWithPage: false,
  existingQuestions: [],
}

const getSimilarFaq = (hasAlternativesPage: boolean) =>
  buildDerivedToolFaqs({ ...faqInput, hasAlternativesPage })[1]

test("category neighbours are called similar tools, not popular alternatives", () => {
  const { question, answer } = getSimilarFaq(false)
  const quickAnswer = buildToolQuickAnswer({
    ...faqInput,
    hasAlternativesPage: false,
  })

  assert.equal(question, "What tools are similar to Acme?")
  assert.equal(answer, "Similar tools on LaunchNests include One and Two.")
  assert.match(
    quickAnswer,
    /Similar tools on LaunchNests include One and Two\.$/
  )
  assert.doesNotMatch(
    `${question} ${answer} ${quickAnswer}`,
    /popular|alternative/i
  )
})

test("a hand-checked list keeps the alternatives wording", () => {
  const { question, answer } = getSimilarFaq(true)

  assert.equal(question, "What are the best alternatives to Acme?")
  assert.match(
    answer,
    /^Popular alternatives to Acme include One and Two\. Compare/
  )
})
