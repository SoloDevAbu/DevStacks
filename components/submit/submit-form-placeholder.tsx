import { submitFormPlaceholder } from "@/utils/styles"

// Keep this under 500 bytes of HTML. Above that, React holds it back and shows the page's own short
// fallback first, so the footer jumps when the form arrives.
export const SubmitFormPlaceholder = () => (
  <div
    role="status"
    aria-label="Loading the submit form"
    className={submitFormPlaceholder}
  />
)
