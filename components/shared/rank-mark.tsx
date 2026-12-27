import { MEDALS } from "@/constants/medals"
import { cn } from "@/lib/utils"
import {
  medalRibbon,
  medalRibbonFold,
  rankMedal,
  rankNumber,
} from "@/utils/styles"

interface RankMarkProps {
  rank: number
  className?: string
}

export const RankMark = ({ rank, className }: RankMarkProps) => {
  const medal = MEDALS[rank]
  if (!medal) return <span className={rankNumber}>{rank}</span>

  return (
    <svg
      viewBox="0 0 28 36"
      role="img"
      aria-label={medal.label}
      className={cn(rankMedal, className)}
    >
      <path d="M4 0h8l6 13h-8z" className={medalRibbonFold} />
      <path d="M24 0h-8l-6 13h8z" className={medalRibbon} />
      <circle cx="14" cy="23" r="13" className={medal.rim} />
      <circle cx="14" cy="23" r="10.25" className={medal.face} />
      <path
        d="M5.5 23a8.5 8.5 0 0 1 8.5-8.5v1.6A6.9 6.9 0 0 0 7.1 23z"
        className={medal.shine}
      />
      <text
        x="14"
        y="27.6"
        textAnchor="middle"
        className={cn("text-[13px] font-extrabold", medal.digit)}
      >
        {rank}
      </text>
    </svg>
  )
}
