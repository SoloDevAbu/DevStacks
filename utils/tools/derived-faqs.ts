import { PRICING, type Pricing } from "@/constants/plans"
import { SITE_CONFIG } from "@/constants/site"
import { ROUTES } from "@/constants/routes"
import { toAbsoluteUrl } from "@/utils/urls"
import { listNames } from "@/utils/text"

export interface Faq {
  id?: string
  question: string
  answer: string
}

interface DerivedFaqInput {
  name: string
  pricing: Pricing
  isOpenSource: boolean
  githubUrl?: string | null
  slug: string
  alternativeNames: readonly string[]
  hasAlternativesPage: boolean
  builtWithNames: readonly string[]
  hasBuiltWithPage: boolean
  existingQuestions: readonly string[]
}

const pricingAnswer = (name: string, pricing: Pricing): string => {
  switch (pricing) {
    case PRICING.FREE:
      return `Yes. ${name} is listed as free to use on ${SITE_CONFIG.name}.`
    case PRICING.OPEN_SOURCE:
      return `Yes. ${name} is open source, so you can use and self-host it for free. Any hosted or managed offering may be priced separately.`
    case PRICING.FREEMIUM:
      return `${name} has a free tier, with paid plans for more usage or features. Check the official pricing page for current limits.`
    case PRICING.PAID:
      return `No. ${name} is a paid product. Check the official website for current plans and any free trial.`
  }
}

// Without a hand-checked list the names are only category neighbours, so nothing here may call them
// popular or alternatives.
const similarToolsAnswer = (names: readonly string[]): string =>
  `Similar tools on ${SITE_CONFIG.name} include ${listNames(names)}.`

// Short, factual answers built from listing fields, for the questions people search before choosing
// a tool. A topic the maker already answered in their own FAQs is skipped.
export const buildDerivedToolFaqs = ({
  name,
  pricing,
  isOpenSource,
  githubUrl,
  slug,
  alternativeNames,
  hasAlternativesPage,
  builtWithNames,
  hasBuiltWithPage,
  existingQuestions,
}: DerivedFaqInput): Faq[] => {
  const asked = existingQuestions.join(" ").toLowerCase()
  const isAnswered = (topic: string) => asked.includes(topic)

  const candidates: Array<{ topic: string; faq: Faq | null }> = [
    {
      topic: "free",
      faq: {
        question: `Is ${name} free?`,
        answer: pricingAnswer(name, pricing),
      },
    },
    {
      topic: "open source",
      faq: isOpenSource
        ? {
            question: `Is ${name} open source?`,
            answer: githubUrl
              ? `Yes. ${name} is open source, and its source code is published at ${githubUrl}.`
              : `Yes. ${name} is open source.`,
          }
        : null,
    },
    {
      topic: "alternative",
      faq:
        alternativeNames.length > 0
          ? {
              question: hasAlternativesPage
                ? `What are the best alternatives to ${name}?`
                : `What tools are similar to ${name}?`,
              answer: hasAlternativesPage
                ? `Popular alternatives to ${name} include ${listNames(alternativeNames)}. Compare them side by side at ${toAbsoluteUrl(ROUTES.ALTERNATIVES(slug))}.`
                : similarToolsAnswer(alternativeNames),
            }
          : null,
    },
    {
      topic: "built with",
      faq:
        builtWithNames.length > 0
          ? {
              question: `What is built with ${name}?`,
              answer: `Products listed on ${SITE_CONFIG.name} that are built with ${name} include ${listNames(builtWithNames)}.${
                hasBuiltWithPage
                  ? ` See the full list at ${toAbsoluteUrl(ROUTES.BUILT_WITH(slug))}.`
                  : ""
              }`,
            }
          : null,
    },
  ]

  return candidates.flatMap(({ topic, faq }) =>
    faq && !isAnswered(topic) ? [faq] : []
  )
}

const TOOL_QUICK_ANSWER_OVERRIDES: Readonly<Record<string, string>> = {
  firebase:
    "Yes — Firebase's Spark plan is free with fixed usage limits (1 GiB Cloud Firestore storage, 50K daily reads, 50K Auth MAUs, and 10 GB Hosting storage), while the Blaze plan is pay-as-you-go and keeps those same no-cost quotas. Cloud Functions and Firebase App Hosting require a Blaze billing account with free monthly allowances before usage billing starts; open-source alternatives include Supabase, Appwrite, and PocketBase.",
}

const TOOL_VERIFIED_FAQS_OVERRIDES: Readonly<Record<string, readonly Faq[]>> = {
  postgresql: [
    {
      question: "Is PostgreSQL open source?",
      answer:
        "Yes, under the PostgreSQL License (an MIT/BSD-style license).",
    },
  ],
  firebase: [
    {
      question: "Is Firebase free?",
      answer:
        "Yes. Firebase's Spark plan is free with no credit card required and includes fixed quotas: Cloud Firestore (1 GiB storage, 10 GiB/month egress, 50,000 reads, 20,000 writes, and 20,000 deletes per day), Firebase Authentication (50,000 Monthly Active Users for Email/Password, Social, and Anonymous sign-in; 50 MAUs for SAML/OIDC), and Firebase Hosting (10 GB storage, 360 MB/day data transfer). The pay-as-you-go Blaze plan keeps those same no-cost quotas and only bills when you exceed them or use Blaze-only services like Cloud Functions (2M free invocations/month), Phone SMS Auth, or Firebase App Hosting.",
    },
    {
      question: "¿Firebase es gratis?",
      answer:
        "Sí. El plan Spark de Firebase es gratis y no requiere tarjeta de crédito, con límites fijos como 1 GiB de almacenamiento en Cloud Firestore, 50.000 lecturas y 20.000 escrituras/eliminaciones al día, 50.000 usuarios activos al mes en Firebase Authentication y 10 GB en Firebase Hosting. El plan Blaze es de pago por uso, conserva esas mismas cuotas gratuitas y solo cobra si las superas o si usas funciones que requieren facturación, como Cloud Functions, autenticación por SMS o Firebase App Hosting.",
    },
    {
      question: "Is Firebase App Hosting free?",
      answer:
        "Firebase App Hosting requires the pay-as-you-go Blaze plan (a Google Cloud Billing account is required), but includes a monthly no-cost quota: 10 GiB/month of uncached outgoing bandwidth (then $0.20/GiB uncached or $0.15/GiB cached) and 5 GB of storage (then $0.10/GB). Underlying Google Cloud services used by App Hosting—Cloud Run, Cloud Build, Artifact Registry, Cloud Logging, and Cloud Secret Manager—also include their own free tiers and bill at standard GCP rates once exceeded.",
    },
  ],
}

const normalizeQuestion = (question: string) =>
  question
    .toLowerCase()
    .replace(/[¿?.,!]/g, "")
    .trim()

export const mergeToolFaqs = ({
  makerFaqs,
  derivedInput,
}: {
  makerFaqs: readonly Faq[]
  derivedInput: Omit<DerivedFaqInput, "existingQuestions">
}): Faq[] => {
  const curatedOverrides = Object.hasOwn(
    TOOL_VERIFIED_FAQS_OVERRIDES,
    derivedInput.slug
  )
    ? TOOL_VERIFIED_FAQS_OVERRIDES[derivedInput.slug]
    : []
  const overrideQuestionKeys = new Set(
    curatedOverrides.map(({ question }) => normalizeQuestion(question))
  )
  const remainingMakerFaqs = makerFaqs.filter(
    ({ question }) => !overrideQuestionKeys.has(normalizeQuestion(question))
  )
  const combinedMakerFaqs = [...curatedOverrides, ...remainingMakerFaqs]
  const derivedFaqs = buildDerivedToolFaqs({
    ...derivedInput,
    existingQuestions: combinedMakerFaqs.map(({ question }) => question),
  })
  return [...combinedMakerFaqs, ...derivedFaqs]
}

// The 40 to 60 word answer shown above the fold, so readers and answer engines get the pricing
// question settled before the details.
export const buildToolQuickAnswer = ({
  slug,
  name,
  pricing,
  alternativeNames,
  hasAlternativesPage,
}: Pick<
  DerivedFaqInput,
  "name" | "pricing" | "alternativeNames" | "hasAlternativesPage"
> & {
  slug?: string
}) => {
  if (slug && Object.hasOwn(TOOL_QUICK_ANSWER_OVERRIDES, slug)) {
    return TOOL_QUICK_ANSWER_OVERRIDES[slug]
  }
  return [
    pricingAnswer(name, pricing),
    alternativeNames.length > 0 &&
      (hasAlternativesPage
        ? `Popular alternatives include ${listNames(alternativeNames)}.`
        : similarToolsAnswer(alternativeNames)),
  ]
    .filter(Boolean)
    .join(" ")
}
