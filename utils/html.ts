const BARE_AMPERSAND = /&(?!#\d{1,7};|#x[\da-f]{1,6};|\w+;)/gi

const escapeMarkup = (value: string) =>
  value
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")

export const escapeHtml = (value: string) => escapeMarkup(value.replace(/&/g, "&amp;"))

// Keeps entities the author wrote, such as &copy;.
export const escapeHtmlKeepingEntities = (value: string) =>
  escapeMarkup(value.replace(BARE_AMPERSAND, "&amp;"))
