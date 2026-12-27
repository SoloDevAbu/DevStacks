import { z } from "zod"
import { LAUNCH_ITEM_TYPE } from "@/constants/launches"

export const changeLaunchWeekSchema = z.object({
  itemType: z.enum([LAUNCH_ITEM_TYPE.TOOL, LAUNCH_ITEM_TYPE.PRODUCT]),
  itemId: z.uuid(),
  launchYear: z.number().int().min(2026).max(2100),
  launchWeek: z.number().int().min(1).max(53),
})

export type ChangeLaunchWeekInput = z.infer<typeof changeLaunchWeekSchema>

// Leave the week out for a live listing, which keeps its own.
export const applyPackLaunchSchema = changeLaunchWeekSchema
  .partial({ launchYear: true, launchWeek: true })
  .refine((d) => (d.launchYear === undefined) === (d.launchWeek === undefined), {
    message: "launchYear and launchWeek must be sent together",
    path: ["launchWeek"],
  })

export type ApplyPackLaunchInput = z.infer<typeof applyPackLaunchSchema>
