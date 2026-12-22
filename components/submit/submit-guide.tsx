import { SUBMISSION_FAQS, SUBMISSION_STEPS } from "@/constants/submit"
import { SITE_CONFIG } from "@/constants/site"
import { cn } from "@/lib/utils"
import {
  aboutSectionBlock,
  aboutSectionTitle,
  dashedFrame,
  dashedFrameRow,
  freeToolCheckTitle,
  monoLabel,
  proseParagraph,
} from "@/utils/styles"

export const SubmitGuide = () => (
  <>
    <section
      aria-labelledby="how-to-submit"
      className={cn(aboutSectionBlock, "border-t")}
    >
      <h2 id="how-to-submit" className={aboutSectionTitle}>
        How to submit to {SITE_CONFIG.name}
      </h2>
      <ol className={dashedFrame}>
        {SUBMISSION_STEPS.map(({ step, title, description }) => (
          <li key={step} className={dashedFrameRow}>
            <span className={monoLabel}>Step {step}</span>
            <h3 className={freeToolCheckTitle}>{title}</h3>
            <p className={proseParagraph}>{description}</p>
          </li>
        ))}
      </ol>
    </section>

    <section aria-labelledby="submit-faqs" className={aboutSectionBlock}>
      <h2 id="submit-faqs" className={aboutSectionTitle}>
        Questions about submitting
      </h2>
      <div className={dashedFrame}>
        {SUBMISSION_FAQS.map(({ question, answer }) => (
          <div key={question} className={dashedFrameRow}>
            <h3 className={freeToolCheckTitle}>{question}</h3>
            <p className={proseParagraph}>{answer}</p>
          </div>
        ))}
      </div>
    </section>
  </>
)
