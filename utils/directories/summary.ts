import {
  DIRECTORY_CHECK_OUTCOME,
  DIRECTORY_FACTS_CHECKED_ON,
} from "@/constants/directories"
import { formatLongDate } from "@/utils/date"
import type {
  DirectoryCheck,
  FreeDofollowPolicy,
  LaunchDirectory,
} from "@/types/directory"

export interface DirectoryCheckSummary {
  total: number
  dofollow: number
  nofollow: number
  unmeasured: number
  withFreeOption: number
  lastCheckedAt: Date | null
}

export const FREE_DOFOLLOW_POLICY_LABELS: Record<
  Exclude<FreeDofollowPolicy, "none">,
  string
> = {
  always: "Free (no badge stated)",
  badge: "Free with badge / backlink",
  "top-rank": "Free if top-ranked",
}

export const isDofollowDirectory = (
  directory: LaunchDirectory,
  checks: ReadonlyMap<string, DirectoryCheck>
): boolean => checks.get(directory.slug)?.outcome === DIRECTORY_CHECK_OUTCOME.DOFOLLOW

export const isFreeDofollowDirectory = (
  directory: LaunchDirectory,
  checks: ReadonlyMap<string, DirectoryCheck>
): boolean =>
  isDofollowDirectory(directory, checks) &&
  Boolean(
    directory.freeOption &&
      directory.freeDofollowPolicy &&
      directory.freeDofollowPolicy !== "none"
  )

export const summarizeDirectoryChecks = (
  directories: readonly LaunchDirectory[],
  checks: ReadonlyMap<string, DirectoryCheck>
): DirectoryCheckSummary => {
  const results = directories.flatMap(({ slug }) => {
    const check = checks.get(slug)
    return check ? [check] : []
  })
  const count = (outcome: DirectoryCheck["outcome"]) =>
    results.filter((check) => check.outcome === outcome).length
  const dofollow = count(DIRECTORY_CHECK_OUTCOME.DOFOLLOW)
  const nofollow = count(DIRECTORY_CHECK_OUTCOME.NOFOLLOW)

  return {
    total: directories.length,
    dofollow,
    nofollow,
    unmeasured: directories.length - dofollow - nofollow,
    withFreeOption: directories.filter(({ freeOption }) => Boolean(freeOption))
      .length,
    lastCheckedAt: results.reduce<Date | null>(
      (latest, { checkedAt }) =>
        !latest || checkedAt > latest ? checkedAt : latest,
      null
    ),
  }
}

export const toPercent = (part: number, whole: number) =>
  whole > 0 ? Math.round((part / whole) * 100) : 0

export const getLatestDirectoryFactsDate = (
  directories: readonly LaunchDirectory[]
): string =>
  directories.reduce(
    (latest, { factsCheckedOn }) =>
      factsCheckedOn && factsCheckedOn > latest ? factsCheckedOn : latest,
    DIRECTORY_FACTS_CHECKED_ON
  )

export const formatDirectoryPricesCheckedLabel = (
  directories: readonly LaunchDirectory[]
): string => {
  const updated = directories.filter(
    (directory) =>
      directory.factsCheckedOn &&
      directory.factsCheckedOn > DIRECTORY_FACTS_CHECKED_ON
  )
  const baseLabel = `Prices checked ${formatLongDate(DIRECTORY_FACTS_CHECKED_ON)}`
  if (updated.length === 0) return baseLabel
  const latestOverride = getLatestDirectoryFactsDate(updated)
  return `${baseLabel} (${updated.map((directory) => directory.name).join(", ")} updated ${formatLongDate(latestOverride)})`
}
