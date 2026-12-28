"use client"

import { useCallback, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { useAuthModal } from "@/hooks/auth/use-auth-modal"
import {
  dashboardEmptyContainer,
  dashboardHeaderSubtitle,
  dashboardHeaderTitle,
  dashboardPageContainer,
} from "@/utils/dashboard/styles"

const LISTING_TITLE = "Sign in to open your listing"
const LISTING_DESCRIPTION =
  "Use the Google account you submitted it with. You will come straight back to this page."

export const DashboardSignInPrompt = ({
  returnPath,
  title = LISTING_TITLE,
  description = LISTING_DESCRIPTION,
}: {
  returnPath: string
  title?: string
  description?: string
}) => {
  const { openAuthModal } = useAuthModal()

  const openSignIn = useCallback(
    () =>
      openAuthModal({
        redirectTo: returnPath,
        title,
        description,
      }),
    [openAuthModal, returnPath, title, description]
  )

  useEffect(openSignIn, [openSignIn])

  return (
    <div className={dashboardPageContainer}>
      <div className={dashboardEmptyContainer}>
        <h1 className={dashboardHeaderTitle}>{title}</h1>
        <p className={dashboardHeaderSubtitle}>{description}</p>
        <Button type="button" className="mt-4" onClick={openSignIn}>
          Sign in
        </Button>
      </div>
    </div>
  )
}
