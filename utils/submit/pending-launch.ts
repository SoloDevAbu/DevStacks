import { PENDING_PREMIUM_STORAGE_PREFIX } from "@/constants/submit"
import type { LaunchItemType } from "@/constants/launches"
import type { PremiumFields } from "@/utils/submit/premium-fields"

const PENDING_LAUNCH_TTL_MS = 7 * 24 * 60 * 60 * 1000

// Premium-only fields are dropped when a listing is created Free, so the paid-in-flow path keeps
// them in this browser until checkout returns and re-applies them to the upgraded listing. Some
// payment methods return in a new tab, so the copy can't live in sessionStorage.
export interface PendingLaunch {
  id: string
  slug: string
  type: LaunchItemType
  premiumFields: PremiumFields
}

type StoredLaunch = PendingLaunch & { savedAt: number }

const storageKey = (itemId: string) =>
  `${PENDING_PREMIUM_STORAGE_PREFIX}${itemId}`

const readStored = (key: string, now: number): StoredLaunch | null => {
  const raw = localStorage.getItem(key)
  if (!raw) return null
  try {
    const launch = JSON.parse(raw) as StoredLaunch
    if (now - launch.savedAt <= PENDING_LAUNCH_TTL_MS) return launch
  } catch {}
  localStorage.removeItem(key)
  return null
}

const dropExpired = (now: number) =>
  Object.keys(localStorage)
    .filter((key) => key.startsWith(PENDING_PREMIUM_STORAGE_PREFIX))
    .forEach((key) => readStored(key, now))

export const savePendingLaunch = (launch: PendingLaunch) => {
  try {
    const savedAt = Date.now()
    dropExpired(savedAt)
    localStorage.setItem(
      storageKey(launch.id),
      JSON.stringify({ ...launch, savedAt })
    )
  } catch {}
}

export const readPendingLaunch = (itemId: string): PendingLaunch | null => {
  try {
    return readStored(storageKey(itemId), Date.now())
  } catch {
    return null
  }
}

export const clearPendingLaunch = (itemId: string) => {
  try {
    localStorage.removeItem(storageKey(itemId))
  } catch {}
}

// Once a maker has edited a field on the listing, that edit is the latest word on it. The other
// fields stay on offer: the dashboard has no inputs for the SEO text, so this copy is the only one.
export const dropStoredFields = (itemId: string, editedFields: string[]) => {
  try {
    const key = storageKey(itemId)
    const launch = readStored(key, Date.now())
    if (!launch) return
    const premiumFields: PremiumFields = Object.fromEntries(
      Object.entries(launch.premiumFields).filter(
        ([field]) => !editedFields.includes(field)
      )
    )
    if (Object.keys(premiumFields).length === 0) {
      localStorage.removeItem(key)
    } else {
      localStorage.setItem(key, JSON.stringify({ ...launch, premiumFields }))
    }
  } catch {}
}
