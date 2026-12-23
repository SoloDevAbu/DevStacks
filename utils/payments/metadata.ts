const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

// Payment metadata is JSON in a text column. Missing or broken metadata reads as empty.
export const parseMetadata = (
  metadata: string | null
): Record<string, unknown> => {
  try {
    const parsed: unknown = JSON.parse(metadata ?? "")
    return isObject(parsed) ? parsed : {}
  } catch {
    return {}
  }
}
