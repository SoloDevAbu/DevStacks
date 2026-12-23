"use client"

import { useState } from "react"
import type { SubmitWeek } from "@/constants/routes"
import {
  getPaymentWeek,
  type ListingSchedule,
} from "@/utils/launches/week-choice"

// The week an upgrade should ask for: the maker's pick, or until then the offered week if there is
// one, or the listing's own. It is null for a live listing, which keeps its week.
export const useUpgradeWeek = (
  listing: ListingSchedule,
  offeredWeek: SubmitWeek | null = null
) => {
  const [pickedWeek, setPickedWeek] = useState<SubmitWeek | null>(offeredWeek)
  const { week } = getPaymentWeek({ wanted: pickedWeek, listing })
  return { week, setPickedWeek }
}
