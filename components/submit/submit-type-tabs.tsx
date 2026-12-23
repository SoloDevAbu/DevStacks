import { Button } from "@/components/ui/button"
import type { LaunchItemType } from "@/constants/launches"
import {
  submitTypeTab,
  submitTypeTabCorner,
  submitTypeTabCorners,
} from "@/utils/styles"

const TYPE_TABS: { type: LaunchItemType; label: string }[] = [
  { type: "product", label: "Product / App" },
  { type: "tool", label: "Developer Tool" },
]

const CORNERS = [
  "top-0 left-0 border-t-2 border-l-2",
  "top-0 right-0 border-t-2 border-r-2",
  "bottom-0 left-0 border-b-2 border-l-2",
  "right-0 bottom-0 border-r-2 border-b-2",
]

interface SubmitTypeTabsProps {
  value: LaunchItemType
  onChange: (type: LaunchItemType) => void
}

export const SubmitTypeTabs = ({ value, onChange }: SubmitTypeTabsProps) => (
  <div className="w-full border-b border-dashed border-border bg-white px-4 py-3 sm:px-6 md:px-8">
    <div
      role="group"
      aria-label="What are you launching?"
      className="grid w-full grid-cols-2 gap-2.5 sm:gap-3"
    >
      {TYPE_TABS.map(({ type, label }) => {
        const isActive = type === value
        return (
          <div key={type} className="group/tab relative flex-1">
            <Button
              type="button"
              variant="outline"
              aria-pressed={isActive}
              onClick={() => onChange(type)}
              className={submitTypeTab(isActive)}
            >
              {label}
            </Button>
            <div className={submitTypeTabCorners(isActive)}>
              {CORNERS.map((corner) => (
                <div
                  key={corner}
                  className={submitTypeTabCorner(isActive, corner)}
                />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  </div>
)
