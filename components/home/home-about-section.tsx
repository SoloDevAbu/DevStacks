import Link from "next/link"
import { HOME_ABOUT } from "@/constants/about"
import { LAUNCH_DATA_TOTAL_LAUNCHES } from "@/constants/guides/launch-data"
import { GUIDE_SLUGS } from "@/constants/guides/slugs"
import { ROUTES } from "@/constants/routes"
import { SectionHeader } from "@/components/shared/section-header"
import { homeAboutSection, proseParagraph, smallTextLink } from "@/utils/styles"

export const HomeAboutSection = () => (
  <section className="flex w-full flex-col">
    <SectionHeader title={HOME_ABOUT.title} />
    <div className={homeAboutSection}>
      {HOME_ABOUT.paragraphs.map((paragraph) => (
        <p key={paragraph} className={proseParagraph}>
          {paragraph}
        </p>
      ))}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Link href={ROUTES.ABOUT} className={smallTextLink}>
          {HOME_ABOUT.linkLabel} →
        </Link>
        <Link
          href={ROUTES.GUIDE(GUIDE_SLUGS.LAUNCH_DATA)}
          className={smallTextLink}
        >
          Startup launch data ({LAUNCH_DATA_TOTAL_LAUNCHES} launches) →
        </Link>
      </div>
    </div>
  </section>
)
