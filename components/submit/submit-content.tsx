import { Suspense } from "react"
import { SubmitForm, type SubmitFormProps } from "./submit-form"
import { SubmitFormPlaceholder } from "./submit-form-placeholder"

// React streams the form late because it is large, and shows a fallback until then. This boundary
// makes that fallback the size of the form, so what follows it doesn't jump. It is a Server
// Component so the page's own Suspense never has to wait for the form's code.
export const SubmitContent = (props: SubmitFormProps) => (
  <Suspense fallback={<SubmitFormPlaceholder />}>
    <SubmitForm {...props} />
  </Suspense>
)
