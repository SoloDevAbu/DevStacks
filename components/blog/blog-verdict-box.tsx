import type { ReactNode } from "react"
import { Check, MinusCircle, Sparkles } from "lucide-react"
import { CornerBrackets } from "@/components/shared/corner-brackets"
import { cn } from "@/lib/utils"
import {
  verdictBox,
  verdictHeaderArea,
  verdictHeader,
  verdictProsConsColumns,
  verdictProsConsTable,
  verdictProsCol,
  verdictConsCol,
} from "@/utils/blog/styles"

export interface BlogVerdictBoxProps {
  summary: string
  pros: string[]
  cons: string[]
  brandName: string
}

const VerdictList = ({
  title,
  items,
  className,
  dotClassName,
}: {
  title: ReactNode
  items: string[]
  className: string
  dotClassName: string
}) => (
  <div className={className}>
    {title}
    <ul className="flex flex-col gap-2.5 text-xs text-slate-700 sm:text-sm">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2">
          <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", dotClassName)} />
          <span className="leading-relaxed">{item}</span>
        </li>
      ))}
    </ul>
  </div>
)

export const BlogVerdictBox = ({
  summary,
  pros,
  cons,
  brandName,
}: BlogVerdictBoxProps) => {
  return (
    <section id="quick-verdict" className={verdictBox}>
      {/* Outer Corner Brackets - perfectly aligned to outer rectangular boundary */}
      <CornerBrackets />

      {/* Top Header & Summary Area */}
      <div className={verdictHeaderArea}>
        <div className={verdictHeader}>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-indigo-700">
              <Sparkles className="size-3.5" />
              <span>LaunchNests Quick Verdict</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              {brandName} at a Glance
            </h2>
          </div>
        </div>

        {/* 40-60 word extractable verdict summary */}
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 font-normal">
          {summary}
        </p>
      </div>

      {/* A story only lists strengths and limits its facts support, so either side can be empty. */}
      {(pros.length > 0 || cons.length > 0) && (
        <div
          className={cn(
            verdictProsConsTable,
            pros.length > 0 && cons.length > 0 && verdictProsConsColumns
          )}
        >
          {pros.length > 0 && (
            <VerdictList
              items={pros}
              className={verdictProsCol}
              dotClassName="bg-emerald-600"
              title={
                <div className="flex items-center gap-2 font-mono text-xs font-bold tracking-wider text-emerald-800 uppercase">
                  <Check className="size-4 text-emerald-600" />
                  <span>Key Strengths</span>
                </div>
              }
            />
          )}
          {cons.length > 0 && (
            <VerdictList
              items={cons}
              className={verdictConsCol}
              dotClassName="bg-slate-400"
              title={
                <div className="flex items-center gap-2 font-mono text-xs font-bold tracking-wider text-slate-700 uppercase">
                  <MinusCircle className="size-4 text-slate-500" />
                  <span>Tradeoffs & Limitations</span>
                </div>
              }
            />
          )}
        </div>
      )}
    </section>
  )
}
