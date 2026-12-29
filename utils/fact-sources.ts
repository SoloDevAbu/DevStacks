import { formatLongDate } from "@/utils/date"

export const buildFactSourcesNote = (
  platformName: string,
  factsCheckedOn: string
) =>
  `Every ${platformName} price, rule and audience figure on this page comes from ${platformName}'s own pages, checked on ${formatLongDate(factsCheckedOn)}. Audience numbers are their own claims; we have not audited them. Prices change, so check the source before you pay.`
