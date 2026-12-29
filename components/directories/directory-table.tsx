import { DirectoryLink } from "@/components/directories/directory-link"
import { MeasuredLink } from "@/components/directories/measured-link"
import { DashedTable } from "@/components/shared/dashed-table"
import { DIRECTORY_COPY } from "@/constants/directories"
import type { DirectoryCheck, LaunchDirectory } from "@/types/directory"

const COLUMNS = [
  "Directory",
  "Free option",
  "Paid options",
  "Review time",
  "Measured link",
] as const

export const DirectoryTable = ({
  directories,
  checks,
}: {
  directories: readonly LaunchDirectory[]
  checks: ReadonlyMap<string, DirectoryCheck>
}) => (
  <DashedTable
    columns={COLUMNS}
    rows={directories.map((directory) => [
      <DirectoryLink key="name" directory={directory} />,
      directory.freeOption ?? DIRECTORY_COPY.NOT_STATED,
      directory.paidOptions ?? DIRECTORY_COPY.NOT_STATED,
      directory.reviewTime ?? DIRECTORY_COPY.NOT_STATED,
      <MeasuredLink
        key="link"
        directory={directory}
        check={checks.get(directory.slug)}
        showPath
      />,
    ])}
  />
)
