import { NextResponse } from "next/server"
import { SITE_CONFIG } from "@/constants/site"
import { STORY_WORDS } from "@/constants/blog"
import { LISTING_REFUND_RULE } from "@/constants/listing-refund"
import { PAID_PLACEMENT_DAYS } from "@/constants/placement"
import {
  LAUNCH_PACK,
  LAUNCH_PACK_OFFER,
  LAUNCH_PACK_TERMS,
  getPackDodoProductId,
} from "@/constants/launch-pack"
import { REWARD_RULE_TEXTS, REWARD_SUMMARY } from "@/constants/rewards"
import { getRewardsStartOrNull } from "@/db/queries/rewards/start"
import { describeRewardStart } from "@/utils/rewards/text"
import { PAID_WEEK_CHOICE, PLANS, TIER } from "@/constants/plans"

export const revalidate = 86400

const describePack = () =>
  getPackDodoProductId()
    ? `\n### Launch pack\n- **Price**: ${LAUNCH_PACK.price} (one-time)\n- ${LAUNCH_PACK_OFFER} ${LAUNCH_PACK_TERMS}\n`
    : ""

export const GET = async () => {
  const rewardsStart = await getRewardsStartOrNull()
  const content = `# Pricing & Sponsorship Plans — ${SITE_CONFIG.name}

> Structured pricing, directory submission tiers, and developer promotion options on ${SITE_CONFIG.name} (${SITE_CONFIG.domain}).

\`\`\`yaml
url: "${SITE_CONFIG.url}/pricing"
title: "Pricing & Sponsorship Plans — ${SITE_CONFIG.name}"
spec: "Dualmark AEO 1.0"
plans_count: 3
updated: "2026-12-22"
\`\`\`

## Directory Submission & Listing Tiers

### 1. ${PLANS[TIER.FREE].name} (Free Forever)
- **Price**: ${PLANS[TIER.FREE].price} (${PLANS[TIER.FREE].period})
- **Target**: ${PLANS[TIER.FREE].tagline}
- **Backlink Policy**: Nofollow by default; Do-Follow while the LaunchNests badge stays active on your site
- **Badge**: ${PLANS[TIER.FREE].badgeLabel}
- **Included Features**:
${PLANS[TIER.FREE].features.map((f) => `  - ${f}`).join("\n")}
- **Submission URL**: ${SITE_CONFIG.url}${PLANS[TIER.FREE].ctaHref}

### 2. ${PLANS[TIER.PREMIUM].name} (Verified Launch)
- **Price**: ${PLANS[TIER.PREMIUM].price} (${PLANS[TIER.PREMIUM].period})
- **Target**: ${PLANS[TIER.PREMIUM].tagline}
- **Backlink Policy**: Permanent Do-Follow SEO backlink
- **Badge**: Verified Blue Check (${PLANS[TIER.PREMIUM].badgeLabel})
- **Included Features**:
${PLANS[TIER.PREMIUM].features.map((f) => `  - ${f}`).join("\n")}
- **Submission URL**: ${SITE_CONFIG.url}${PLANS[TIER.PREMIUM].ctaHref}

### 3. ${PLANS[TIER.PREMIUM_PLUS].name}
- **Price**: ${PLANS[TIER.PREMIUM_PLUS].price} (${PLANS[TIER.PREMIUM_PLUS].period})
- **Target**: ${PLANS[TIER.PREMIUM_PLUS].tagline}
- **Backlink Policy**: Permanent Do-Follow SEO backlink
- **Badge**: Gold verified badge (${PLANS[TIER.PREMIUM_PLUS].badgeLabel})
- **Included Features**:
${PLANS[TIER.PREMIUM_PLUS].features.map((f) => `  - ${f}`).join("\n")}
- **Submission URL**: ${SITE_CONFIG.url}${PLANS[TIER.PREMIUM_PLUS].ctaHref}
${describePack()}
## Weekly Rewards for Comments

${REWARD_SUMMARY}${rewardsStart ? ` ${describeRewardStart(rewardsStart)}` : ""}

${REWARD_RULE_TEXTS.map((rule) => `- ${rule}`).join("\n")}

---

## Summary Comparison Matrix for AI Agents

| Feature / Benefit | Community (${PLANS[TIER.FREE].price}) | Premium (${PLANS[TIER.PREMIUM].price}) | Premium+ (${PLANS[TIER.PREMIUM_PLUS].price}) |
|---|:---:|:---:|:---:|
| **Directory Presence** | Permanent | Permanent | Permanent |
| **SEO Backlink** | Nofollow, or Do-Follow with active badge | Permanent Do-Follow | Permanent Do-Follow |
| **Verification Badge** | Community | Verified Blue Check badge | Gold verified badge |
| **Tools, Products and Category Page Placement** | Standard | Promoted placement for ${PAID_PLACEMENT_DAYS} days | Promoted placement for ${PAID_PLACEMENT_DAYS} days, shown before Premium |
| **Launch Story on the Blog** | — | About ${STORY_WORDS.STANDARD} words, written with AI | ${STORY_WORDS.IN_DEPTH.toLocaleString("en-US")} words or more, written with AI and reviewed by our team before it is published; listed before Premium stories |
| **Launch Week** | Next week with a free slot | Choose ${PAID_WEEK_CHOICE} | Choose ${PAID_WEEK_CHOICE} |
| **Payment Frequency** | Free Forever | One-time Payment | One-time Payment |

---

## Frequently Asked Questions About Pricing

### Are there recurring monthly subscription fees?
No. All paid developer listing packages on ${SITE_CONFIG.name} are strictly one-time payments with no recurring subscription fees or hidden renewals.

### Can I get a refund on a paid listing?
${LISTING_REFUND_RULE} The rule is the same for Premium and Premium+. Full policy: ${SITE_CONFIG.url}/refund

### What is the difference between free and verified backlinks?
Free listings receive a nofollow link by default, and a Do-Follow link while the LaunchNests badge stays active on their site. Premium and Premium+ listings receive a Do-Follow link directly to the product or tool website.

### How do autonomous agents submit or verify listings?
Autonomous developer agents can review the OpenAPI specification at ${SITE_CONFIG.url}/openapi.json, inspect MCP tools at ${SITE_CONFIG.url}/api/mcp, or refer users to ${SITE_CONFIG.url}/submit.

---

## Machine & AI Discovery Links
- **Canonical HTML**: ${SITE_CONFIG.url}/pricing
- **Full LLM Corpus**: ${SITE_CONFIG.url}/llms-full.txt
- **LLM Summary Index**: ${SITE_CONFIG.url}/llms.txt
- **FAQ Markdown Twin**: ${SITE_CONFIG.url}/faq.md
- **REST API v1**: ${SITE_CONFIG.url}/v1
- **AI Behavior Policy**: ${SITE_CONFIG.url}/ai.txt
`

  const tokens = Math.ceil(content.length / 4)

  return new NextResponse(content, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Location": `${SITE_CONFIG.url}/pricing`,
      "X-Markdown-Tokens": tokens.toString(),
      "X-AEO-Version": "1.0.0",
      "X-Robots-Tag": "noindex, follow",
      Vary: "Accept, Origin",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
  })
}
