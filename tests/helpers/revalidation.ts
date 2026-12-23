// Next reads AsyncLocalStorage from globalThis, which its server sets up first.
import "next/dist/server/node-environment-baseline"
import { workAsyncStorage } from "next/dist/server/app-render/work-async-storage.external"

type WorkStore = Parameters<typeof workAsyncStorage.run>[0]

// Runs code inside the request store Next needs for revalidatePath and returns the tags it expired.
export const collectRevalidatedTags = async (
  run: () => unknown
): Promise<string[]> => {
  const store = {
    route: "/test",
    incrementalCache: {},
    afterContext: { after: () => undefined },
  } as unknown as WorkStore

  await workAsyncStorage.run(store, async () => run())
  return (store.pendingRevalidatedTags ?? []).map(({ tag }) => tag)
}
