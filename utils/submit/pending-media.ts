import {
  SUBMIT_MEDIA_DB_NAME,
  SUBMIT_MEDIA_STORE_NAME,
} from "@/constants/submit"

export type PendingMediaKey =
  | "logo"
  | "screenshot-0"
  | "screenshot-1"
  | "screenshot-2"

interface PendingMediaRecord {
  key: PendingMediaKey
  file: File
  savedAt: number
}

const openMediaDb = (): Promise<IDBDatabase | null> => {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null)
  }

  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(SUBMIT_MEDIA_DB_NAME, 1)
      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(SUBMIT_MEDIA_STORE_NAME)) {
          db.createObjectStore(SUBMIT_MEDIA_STORE_NAME, { keyPath: "key" })
        }
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

export const savePendingMediaFile = async (
  key: PendingMediaKey,
  file: File
): Promise<void> => {
  const db = await openMediaDb()
  if (!db) return

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(SUBMIT_MEDIA_STORE_NAME, "readwrite")
      const store = tx.objectStore(SUBMIT_MEDIA_STORE_NAME)
      const record: PendingMediaRecord = { key, file, savedAt: Date.now() }
      store.put(record)
      tx.oncomplete = () => {
        db.close()
        resolve()
      }
      tx.onerror = () => {
        db.close()
        resolve()
      }
    } catch {
      db.close()
      resolve()
    }
  })
}

export const removePendingMediaFile = async (
  key: PendingMediaKey
): Promise<void> => {
  const db = await openMediaDb()
  if (!db) return

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(SUBMIT_MEDIA_STORE_NAME, "readwrite")
      const store = tx.objectStore(SUBMIT_MEDIA_STORE_NAME)
      store.delete(key)
      tx.oncomplete = () => {
        db.close()
        resolve()
      }
      tx.onerror = () => {
        db.close()
        resolve()
      }
    } catch {
      db.close()
      resolve()
    }
  })
}

export const syncPendingScreenshotsToDb = async (
  files: File[]
): Promise<void> => {
  const screenshotKeys: PendingMediaKey[] = [
    "screenshot-0",
    "screenshot-1",
    "screenshot-2",
  ]
  await Promise.all(
    screenshotKeys.map((key, index) => {
      const file = files[index]
      return file ? savePendingMediaFile(key, file) : removePendingMediaFile(key)
    })
  )
}

const MEDIA_TTL_MS = 24 * 60 * 60 * 1000

export const getAllPendingMedia = async (): Promise<{
  logo: File | null
  screenshots: File[]
}> => {
  const db = await openMediaDb()
  if (!db) return { logo: null, screenshots: [] }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(SUBMIT_MEDIA_STORE_NAME, "readwrite")
      const store = tx.objectStore(SUBMIT_MEDIA_STORE_NAME)
      const request = store.getAll()

      request.onsuccess = () => {
        const now = Date.now()
        const records = (request.result ?? []) as PendingMediaRecord[]
        let logo: File | null = null
        const screenshotMap = new Map<number, File>()

        for (const rec of records) {
          if (typeof rec.savedAt === "number" && now - rec.savedAt > MEDIA_TTL_MS) {
            store.delete(rec.key)
            continue
          }
          if (rec.key === "logo" && rec.file) {
            logo = rec.file
          } else if (rec.key.startsWith("screenshot-") && rec.file) {
            const idx = Number.parseInt(rec.key.replace("screenshot-", ""), 10)
            if (Number.isFinite(idx)) {
              screenshotMap.set(idx, rec.file)
            }
          }
        }

        const screenshots = Array.from(screenshotMap.entries())
          .sort((a, b) => a[0] - b[0])
          .map(([, file]) => file)

        db.close()
        resolve({ logo, screenshots })
      }

      request.onerror = () => {
        db.close()
        resolve({ logo: null, screenshots: [] })
      }
    } catch {
      db.close()
      resolve({ logo: null, screenshots: [] })
    }
  })
}

export const clearAllPendingMedia = async (): Promise<void> => {
  const db = await openMediaDb()
  if (!db) return

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(SUBMIT_MEDIA_STORE_NAME, "readwrite")
      const store = tx.objectStore(SUBMIT_MEDIA_STORE_NAME)
      store.clear()
      tx.oncomplete = () => {
        db.close()
        resolve()
      }
      tx.onerror = () => {
        db.close()
        resolve()
      }
    } catch {
      db.close()
      resolve()
    }
  })
}
