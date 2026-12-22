import { isSameList, type ListingFaq } from "@/utils/submit/premium-fields"

export interface ListingMedia {
  images: string[]
  faqs: ListingFaq[]
}

export const toListingMedia = ({
  images,
  faqs,
}: {
  images?: string[] | null
  faqs?: ListingFaq[] | null
}): ListingMedia => ({
  images: images ?? [],
  faqs: faqs?.map(({ question, answer }) => ({ question, answer })) ?? [],
})

const hasAnyText = ({ question, answer }: ListingFaq) =>
  Boolean(question.trim() || answer.trim())

const getCompleteFaqs = (faqs: ListingFaq[]): ListingFaq[] =>
  faqs
    .map(({ question, answer }) => ({
      question: question.trim(),
      answer: answer.trim(),
    }))
    .filter(({ question, answer }) => question && answer)

// Saving replaces the whole list, so a list goes out only when the maker changed it.
export const getChangedMedia = (
  current: ListingMedia,
  saved: ListingMedia
): Partial<ListingMedia> => {
  const faqs = getCompleteFaqs(current.faqs)
  const hasNewFaqs =
    JSON.stringify(faqs) !== JSON.stringify(getCompleteFaqs(saved.faqs))
  return {
    ...(!isSameList(current.images, saved.images) && {
      images: current.images,
    }),
    ...(hasNewFaqs && { faqs }),
  }
}

// Shows fields that were just restored on the server in a form the maker may already have edited.
export const mergeRestoredMedia = (
  current: ListingMedia,
  saved: ListingMedia,
  restored: Partial<ListingMedia>
): ListingMedia => ({
  images:
    restored.images && isSameList(current.images, saved.images)
      ? restored.images
      : current.images,
  faqs: restored.faqs
    ? [...current.faqs.filter(hasAnyText), ...restored.faqs]
    : current.faqs,
})

// An update leaves out fields that aren't sent, so emptying one has to send the empty value.
export const toEditedText = (
  value: string,
  saved?: string | null
): string | undefined => value.trim() || (saved ? "" : undefined)
