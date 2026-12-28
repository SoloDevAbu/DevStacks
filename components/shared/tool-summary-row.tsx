import Link from "next/link"
import { ProductLogo } from "@/components/shared/product-logo"
import { Badge } from "@/components/ui/badge"
import { PRICING } from "@/constants/plans"
import { ROUTES } from "@/constants/routes"
import type { FullTool } from "@/lib/tools/resolve-tool"
import {
  mainCategoryLink,
  mutedText,
  pageHeaderMeta,
  toolSummaryRow,
} from "@/utils/styles"
import { getFaviconUrl } from "@/utils/urls"

interface ToolSummaryRowProps {
  tool: Pick<
    FullTool,
    | "slug"
    | "name"
    | "tagline"
    | "logoUrl"
    | "websiteUrl"
    | "pricing"
    | "buildsCount"
    | "upvotesCount"
  >
  isOpenSource?: boolean
}

export const ToolSummaryRow = ({
  tool,
  isOpenSource = false,
}: ToolSummaryRowProps) => (
  <div className={toolSummaryRow}>
    <div className="flex min-w-0 items-center gap-4">
      <ProductLogo
        text={tool.name.slice(0, 2).toUpperCase()}
        imageUrl={tool.logoUrl?.trim() || getFaviconUrl(tool.websiteUrl)}
        websiteUrl={tool.websiteUrl}
        alt={tool.name}
        bgColor="bg-slate-900"
        textColor="text-white"
        className="size-12 shrink-0 rounded-lg border border-slate-200 text-lg"
      />
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={ROUTES.TOOL(tool.slug)} className={mainCategoryLink}>
            {tool.name}
          </Link>
          <Badge variant="outline">{tool.pricing}</Badge>
          {isOpenSource && tool.pricing !== PRICING.OPEN_SOURCE && (
            <Badge variant="secondary">Open Source</Badge>
          )}
        </div>
        <p className={mutedText}>{tool.tagline}</p>
      </div>
    </div>
    <p className={pageHeaderMeta}>
      <span>{tool.buildsCount} builds</span>
      <span>{tool.upvotesCount} upvotes</span>
    </p>
  </div>
)
