// "Live Translate", "live-translate" and "LiveTranslate" are the same name to someone searching.
export const toCompactText = (text: string): string =>
  text.toLowerCase().replace(/[\s._-]+/g, "")

export const escapeLikePattern = (text: string): string =>
  text.replace(/[\\%_]/g, "\\$&")

// Turns a typed or pasted website address into "host/path", or null when the text isn't one.
export const toWebsiteAddress = (text: string): string | null => {
  const address = text
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/[?#].*$/, "")
    .replace(/\/+$/, "")
  const host = address.split("/")[0]
  return /^[^\s.]+(\.[^\s.]+)+$/.test(host) && !/\s/.test(address)
    ? address
    : null
}
