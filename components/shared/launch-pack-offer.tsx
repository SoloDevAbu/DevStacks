"use client"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import {
  LAUNCH_PACK,
  LAUNCH_PACK_OFFER,
  LAUNCH_PACK_TERMS,
} from "@/constants/launch-pack"
import type { LaunchFunnelPlace } from "@/constants/launches"
import { useAuthModal } from "@/hooks/auth/use-auth-modal"
import { useLaunchPack } from "@/hooks/launches/use-launch-pack"
import { useCheckout } from "@/hooks/payments/use-checkout"
import { useSession } from "@/lib/auth/client"
import { trackLaunchFunnel } from "@/lib/analytics/events"
import { launchPackRow } from "@/utils/styles"
import { cn } from "@/lib/utils"

interface LaunchPackOfferProps {
  place: LaunchFunnelPlace
  // Runs before the page is left for checkout, so work on it can be saved.
  onBeforeCheckout?: () => void
  // Replaces the default sign-in for a visitor who has no account yet.
  onSignIn?: () => void
  returnToSubmit?: boolean
  showTerms?: boolean
  className?: string
}

// Hidden where the pack isn't sold, and for makers who still have pack launches to use.
export const LaunchPackOffer = ({
  place,
  onBeforeCheckout,
  onSignIn,
  returnToSubmit = false,
  showTerms = false,
  className,
}: LaunchPackOfferProps) => {
  const { data: session } = useSession()
  const { openAuthModal } = useAuthModal()
  const { data: pack } = useLaunchPack(session?.user.id)
  const checkout = useCheckout()

  if (!pack?.isOnSale || pack.balance) return null

  const buy = () => {
    if (!session?.user) {
      if (onSignIn) onSignIn()
      else openAuthModal()
      return
    }
    trackLaunchFunnel("launch_pack_click", { tier: LAUNCH_PACK.tier, place })
    onBeforeCheckout?.()
    checkout.mutate({ paymentType: "pack", returnToSubmit })
  }

  return (
    <div className={cn(launchPackRow, className)}>
      <p>
        {LAUNCH_PACK_OFFER}
        {showTerms && ` ${LAUNCH_PACK_TERMS}`}
      </p>
      <Button
        type="button"
        variant="outline"
        disabled={checkout.isPending}
        onClick={buy}
      >
        {checkout.isPending && <Spinner className="size-3.5" />}
        {LAUNCH_PACK.ctaText}
      </Button>
    </div>
  )
}
