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

const TITLE = "Sign in to open your listing"
const DESCRIPTION =
  "Use the Google account you submitted it with. You will come straight back to this page."

export const DashboardSignInPrompt = ({
  returnPath,
}: {
  returnPath: string
}) => {
  const { openAuthModal } = useAuthModal()

  const openSignIn = useCallback(
    () =>
      openAuthModal({
        redirectTo: returnPath,
        title: TITLE,
        description: DESCRIPTION,
      }),
    [openAuthModal, returnPath]
  )

  useEffect(openSignIn, [openSignIn])

  return (
    <div className={dashboardPageContainer}>
      <div className={dashboardEmptyContainer}>
        <h1 className={dashboardHeaderTitle}>{TITLE}</h1>
        <p className={dashboardHeaderSubtitle}>{DESCRIPTION}</p>
        <Button type="button" className="mt-4" onClick={openSignIn}>
          Sign in
        </Button>
      </div>
    </div>
  )
}
