// Every route runs to the end whatever the others do. The error is thrown only afterwards, because
// Cloudflare marks a scheduled run as failed when the promise it waits for rejects.
export const runCronRoutes = async (
  routes: readonly string[],
  triggerRoute: (route: string) => Promise<boolean>
): Promise<void> => {
  const results = await Promise.all(
    routes.map(async (route) => {
      try {
        return { route, isOk: await triggerRoute(route) }
      } catch (err) {
        console.error(`[Cron] ${route} could not be reached:`, err)
        return { route, isOk: false }
      }
    })
  )

  const failed = results.filter(({ isOk }) => !isOk).map(({ route }) => route)
  if (failed.length > 0) {
    throw new Error(`[Cron] Failed: ${failed.join(", ")}`)
  }
}
