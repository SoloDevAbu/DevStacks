import type { LaunchDirectory } from "@/types/directory"

export const describeDirectory = ({
  name,
  summary,
  freeOption,
  sample,
}: LaunchDirectory) =>
  [
    `${name}: ${summary}`,
    freeOption && `Free: ${freeOption}.`,
    sample
      ? "Includes a weekly machine check of the link on a real listing."
      : "We can't measure its link automatically.",
  ]
    .filter(Boolean)
    .join(" ")
