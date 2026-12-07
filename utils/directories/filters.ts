import { DIRECTORY_CHECK_OUTCOME } from "@/constants/directories"
import type { DirectoryCheck, LaunchDirectory } from "@/types/directory"

export const hasFreeDirectoryOption = (directory: LaunchDirectory): boolean =>
  Boolean(directory.freeOption) &&
  !directory.freeOption!.trim().toLowerCase().startsWith("none")

export const filterDofollowDirectories = (
  directories: readonly LaunchDirectory[],
  checks: ReadonlyMap<string, DirectoryCheck>
): LaunchDirectory[] =>
  directories.filter(
    (directory) =>
      checks.get(directory.slug)?.outcome === DIRECTORY_CHECK_OUTCOME.DOFOLLOW
  )

export const filterFreeDofollowDirectories = (
  directories: readonly LaunchDirectory[],
  checks: ReadonlyMap<string, DirectoryCheck>
): LaunchDirectory[] =>
  filterDofollowDirectories(directories, checks).filter(hasFreeDirectoryOption)
