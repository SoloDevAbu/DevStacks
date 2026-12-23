import {
  DIRECTORY_CHECK_OUTCOME_META,
  DIRECTORY_COPY,
} from "@/constants/directories"
import type { DirectoryCheck, LaunchDirectory } from "@/types/directory"

export const getCheckLabel = (
  { sample }: LaunchDirectory,
  check: DirectoryCheck | undefined
) => {
  if (check) return DIRECTORY_CHECK_OUTCOME_META[check.outcome].label
  return sample ? DIRECTORY_COPY.NOT_CHECKED : DIRECTORY_COPY.NOT_MEASURED
}
