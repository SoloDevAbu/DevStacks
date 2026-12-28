import type { ReactNode } from "react"
import { factRow } from "@/utils/styles"

export interface DirectoryFact {
  label: string
  value: ReactNode
}

export const DirectoryFactList = ({
  facts,
}: {
  facts: readonly DirectoryFact[]
}) => (
  <dl>
    {facts.map(({ label, value }) => (
      <div key={label} className={factRow}>
        <dt className="font-semibold text-slate-900">{label}</dt>
        <dd className="min-w-0 break-words text-slate-600">{value}</dd>
      </div>
    ))}
  </dl>
)
