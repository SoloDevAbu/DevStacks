"use client"

import { useState } from "react"
import {
  getChangedMedia,
  mergeRestoredMedia,
  toListingMedia,
  type ListingMedia,
} from "@/utils/dashboard/listing-edit"
import type { ListingFaq } from "@/utils/submit/premium-fields"

// The screenshots and FAQs of an edit form, next to what the listing already has saved.
export const useListingMedia = (
  listing: Parameters<typeof toListingMedia>[0]
) => {
  const [saved, setSaved] = useState(() => toListingMedia(listing))
  const [media, setMedia] = useState(saved)

  const setImages = (images: string[]) =>
    setMedia((current) => ({ ...current, images }))

  const setFaqs = (update: (faqs: ListingFaq[]) => ListingFaq[]) =>
    setMedia((current) => ({ ...current, faqs: update(current.faqs) }))

  return {
    ...media,
    setImages,
    addFaq: () => setFaqs((faqs) => [...faqs, { question: "", answer: "" }]),
    removeFaq: (index: number) =>
      setFaqs((faqs) => faqs.filter((_, i) => i !== index)),
    updateFaq: (index: number, field: keyof ListingFaq, value: string) =>
      setFaqs((faqs) =>
        faqs.map((faq, i) => (i === index ? { ...faq, [field]: value } : faq))
      ),
    showRestored: (restored: Partial<ListingMedia>) => {
      setMedia((current) => mergeRestoredMedia(current, saved, restored))
      setSaved({
        images: restored.images ?? saved.images,
        faqs: restored.faqs ?? saved.faqs,
      })
    },
    getChanges: () => getChangedMedia(media, saved),
  }
}
