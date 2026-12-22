interface PollState {
  dataUpdateCount: number
  errorUpdateCount: number
  error: unknown
}

const isSignedOut = (error: unknown) =>
  (error as { status?: number } | null)?.status === 401

// Failed reads count too, so polling also ends during an outage. Signed out, it can't succeed.
export const canKeepPolling = (
  { dataUpdateCount, errorUpdateCount, error }: PollState,
  limit: number
): boolean => !isSignedOut(error) && dataUpdateCount + errorUpdateCount < limit
