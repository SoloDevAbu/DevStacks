import Link from "next/link"
import { ROUTES } from "@/constants/routes"
import type { LaunchDirectory } from "@/types/directory"
import { textRowLink } from "@/utils/styles"

export const DirectoryLink = ({
  directory,
}: {
  directory: LaunchDirectory
}) => (
  <Link href={ROUTES.DIRECTORY(directory.slug)} className={textRowLink}>
    {directory.name}
  </Link>
)
