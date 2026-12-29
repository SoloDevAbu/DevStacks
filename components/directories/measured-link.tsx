import { CheckOutcomeBadge } from "@/components/directories/check-outcome-badge"
import { DIRECTORY_COPY, LINK_PATH } from "@/constants/directories"
import type { DirectoryCheck, LaunchDirectory } from "@/types/directory"
import { mutedText } from "@/utils/styles"

interface MeasuredLinkProps {
  directory: LaunchDirectory
  check?: DirectoryCheck
  showPath?: boolean
}

export const MeasuredLink = ({
  directory,
  check,
  showPath = false,
}: MeasuredLinkProps) => {
  if (!directory.sample) {
    return <span className={mutedText}>{DIRECTORY_COPY.NOT_MEASURED}</span>
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <CheckOutcomeBadge check={check} />
      {showPath && check?.linkPath === LINK_PATH.REDIRECT && (
        <span className={mutedText}>via redirect</span>
      )}
    </div>
  )
}
