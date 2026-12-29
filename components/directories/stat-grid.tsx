import { mutedText, statCell, statGrid, statValue } from "@/utils/styles"

interface DirectoryStat {
  label: string
  value: string | number
}

export const DirectoryStatGrid = ({
  stats,
}: {
  stats: readonly DirectoryStat[]
}) => (
  <dl className={statGrid}>
    {stats.map(({ label, value }) => (
      <div key={label} className={statCell}>
        <dt className={mutedText}>{label}</dt>
        <dd className={statValue}>{value}</dd>
      </div>
    ))}
  </dl>
)
