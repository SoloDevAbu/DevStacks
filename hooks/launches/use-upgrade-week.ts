"use client"

import { useState } from "react"
import type { SubmitWeek } from "@/constants/routes"
import {
  getPaymentWeek,
  type ListingSchedule,
} from "@/utils/launches/week-choice"

// The week an upgrade should ask for: the maker's pick, or the listing's own week until then. It is
// null for a live listing, which keeps its week.
export const useUpgradeWeek = (listing: ListingSchedule) => {
  const [pickedWeek, setPickedWeek] = useState<SubmitWeek | null>(null)
  const { week } = getPaymentWeek({ wanted: pickedWeek, listing })
  return { week, setPickedWeek }
}
