// Kept apart from lib/validation/comment.ts so the comment box doesn't load zod in the browser.
const URL_REGEX =
  /(https?:\/\/|www\.)[^\s]+|[a-zA-Z0-9-]+\.(com|org|net|io|co|app|dev|ai|xyz|me|tech|info|biz|site|online|cloud|software|agency)[^\s]*/i

export const containsLink = (text: string): boolean => URL_REGEX.test(text)
