const MAX_LISTED_NAMES = 4

// "A, B and C", capped so an answer never turns into a long list.
export const listNames = (
  names: readonly string[],
  maxNames = MAX_LISTED_NAMES
) => {
  const shown = names.slice(0, maxNames)
  return shown.length > 1
    ? `${shown.slice(0, -1).join(", ")} and ${shown.at(-1)}`
    : (shown[0] ?? "")
}
