import { useMutation } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import {
  closeAdminRefundMark,
  decideAdminReward,
  moveAdminBlogToReview,
  publishAdminBlog,
  regenerateAdminBlog,
  removeAdminComment,
  resolveAdminClaimApi,
  reviewAdminRevision,
  reviewAdminSubmission,
  updateAdminAdStatus,
} from "@/lib/api/admin"

// Admin pages are Server Components, so a settled mutation re-renders them from the server.
// A failed one does too: a story that could not be written then shows its error.
const useAdminMutation = <TVariables, TData>(
  mutationFn: (variables: TVariables) => Promise<TData>
) => {
  const router = useRouter()
  return useMutation({ mutationFn, onSettled: () => router.refresh() })
}

export const useReviewSubmission = () => useAdminMutation(reviewAdminSubmission)

export const useReviewRevision = () => useAdminMutation(reviewAdminRevision)

export const useUpdateAdStatus = () => useAdminMutation(updateAdminAdStatus)

export const useCloseRefundMark = () => useAdminMutation(closeAdminRefundMark)

export const useRegenerateBlog = () => useAdminMutation(regenerateAdminBlog)

export const usePublishBlog = () => useAdminMutation(publishAdminBlog)

export const useMoveBlogToReview = () => useAdminMutation(moveAdminBlogToReview)

export const useResolveClaim = () => useAdminMutation(resolveAdminClaimApi)

export const useDecideReward = () => useAdminMutation(decideAdminReward)

export const useRemoveComment = () => useAdminMutation(removeAdminComment)
