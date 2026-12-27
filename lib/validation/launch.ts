import { z } from "zod"
import { LAUNCH_ITEM_TYPE } from "@/constants/launches"

export const changeLaunchWeekSchema = z.object({
  itemType: z.enum([LAUNCH_ITEM_TYPE.TOOL, LAUNCH_ITEM_TYPE.PRODUCT]),
  itemId: z.uuid(),
  launchYear: z.number().int().min(2026).max(2100),
  launchWeek: z.number().int().min(1).max(53),
})

export type ChangeLaunchWeekInput = z.infer<typeof changeLaunchWeekSchema>
