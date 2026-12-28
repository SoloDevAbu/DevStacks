"use client"

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  ReactNode,
  Suspense,
  useEffect,
} from "react"
import dynamic from "next/dynamic"
import { useSession } from "@/lib/auth/client"
import { useRouter, useSearchParams, usePathname } from "next/navigation"
import {
  trackLogin,
  trackSignInStart,
  trackSignUp,
} from "@/lib/analytics/events"
import { SIGN_IN_REASON, type SignInReason } from "@/constants/votes"
import { useResumePendingVote } from "@/hooks/shared/use-resume-pending-vote"
import { getSameSitePath } from "@/utils/auth/return-path"
import { clearCachedInteractions } from "@/utils/cached-interactions"
import {
  clearPendingVote,
  savePendingVote,
  type PendingVote,
} from "@/utils/votes/pending-vote"

// Only loaded once someone opens it, keeping the auth UI out of every page's initial bundle.
const AuthDialog = dynamic(
  () => import("@/components/auth/auth-dialog").then((mod) => mod.AuthDialog),
  { ssr: false }
)

interface OpenAuthModalOptions {
  defaultTab?: "signin" | "signup"
  redirectTo?: string
  onAuthenticated?: () => void
  title?: string
  description?: string
  reason?: SignInReason
  // Cast once the visitor is back from Google.
  pendingVote?: PendingVote
}

interface AuthModalContextValue {
  isOpen: boolean
  openAuthModal: (options?: OpenAuthModalOptions) => void
  closeAuthModal: () => void
  requireAuth: (action: () => void, options?: OpenAuthModalOptions) => void
}

const AuthModalContext = createContext<AuthModalContextValue | null>(null)

const AuthQueryListener = () => {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const { openAuthModal } = useAuthModal()
  const { data: session, isPending } = useSession()

  useEffect(() => {
    if (isPending) return
    if (session?.user) return

    const redirectPath = searchParams.get("redirect")
    if (redirectPath) {
      window.history.replaceState({}, "", pathname)

      const isTool = redirectPath.includes("type=tool")
      const isProduct =
        redirectPath.includes("type=product") ||
        redirectPath.includes("showcase")

      openAuthModal({
        redirectTo: redirectPath,
        title: isTool
          ? "Sign in with Google to launch a developer tool"
          : isProduct
            ? "Sign in with Google to launch a product"
            : "Sign in with Google to launch",
        description: isTool
          ? "Connect with your Google account to list your developer tool, API, or infrastructure."
          : isProduct
            ? "Connect with your Google account to launch your product and declare your tech stack."
            : "Connect with your Google account to launch your product or developer tool.",
      })
    }
  }, [searchParams, isPending, session?.user, openAuthModal, pathname])

  return null
}

export const AuthModalProvider = ({ children }: { children: ReactNode }) => {
  const [isOpen, setIsOpen] = useState(false)
  const [options, setOptions] = useState<OpenAuthModalOptions>({})
  const { data: session, isPending } = useSession()
  const router = useRouter()

  useResumePendingVote(session?.user?.id)

  useEffect(() => {
    if (!isPending && !session?.user) clearCachedInteractions()
  }, [isPending, session?.user])

  useEffect(() => {
    if (session?.user?.id && typeof window !== "undefined") {
      const pendingMethod = sessionStorage.getItem("pending_auth_login")
      if (pendingMethod) {
        sessionStorage.removeItem("pending_auth_login")
        const createdAt = (session.user as { createdAt?: string | Date })
          .createdAt
        const isNewUser =
          createdAt && Date.now() - new Date(createdAt).getTime() < 120_000
        if (isNewUser) {
          trackSignUp(pendingMethod)
        } else {
          trackLogin(pendingMethod)
        }
      }
    }
  }, [session?.user?.id, session?.user])

  const openAuthModal = useCallback((opts: OpenAuthModalOptions = {}) => {
    // redirectTo can come straight from a link (?redirect=), so no caller may send it off-site.
    setOptions({
      ...opts,
      redirectTo: getSameSitePath(opts.redirectTo, window.location.origin),
    })
    setIsOpen(true)
  }, [])

  const closeAuthModal = useCallback(() => {
    setIsOpen(false)
    setOptions({})
  }, [])

  const requireAuth = useCallback(
    (action: () => void, opts: OpenAuthModalOptions = {}) => {
      if (session?.user) {
        action()
      } else {
        openAuthModal({
          ...opts,
          onAuthenticated: () => {
            action()
            opts.onAuthenticated?.()
          },
        })
      }
    },
    [session?.user, openAuthModal]
  )

  const handleSuccess = useCallback(() => {
    if (options.onAuthenticated) {
      options.onAuthenticated()
    }
    if (options.redirectTo) {
      router.push(options.redirectTo)
      router.refresh()
    }
  }, [options, router])

  const handleSignInStart = () => {
    trackSignInStart(options.reason ?? SIGN_IN_REASON.OTHER)
    if (options.pendingVote) savePendingVote(options.pendingVote)
    else clearPendingVote()
  }

  // A new value on every render would make the pages below re-render whenever the session loads.
  const contextValue = useMemo(
    () => ({ isOpen, openAuthModal, closeAuthModal, requireAuth }),
    [isOpen, openAuthModal, closeAuthModal, requireAuth]
  )

  return (
    <AuthModalContext.Provider value={contextValue}>
      {children}
      <Suspense fallback={null}>
        <AuthQueryListener />
      </Suspense>
      {isOpen && (
        <AuthDialog
          open={isOpen}
          onOpenChange={setIsOpen}
          defaultTab={options.defaultTab ?? "signin"}
          redirectTo={options.redirectTo}
          onSuccess={handleSuccess}
          onSignInStart={handleSignInStart}
          onSignInFailed={clearPendingVote}
          title={options.title}
          description={options.description}
        />
      )}
    </AuthModalContext.Provider>
  )
}

export const useAuthModal = () => {
  const context = useContext(AuthModalContext)
  if (!context) {
    throw new Error("useAuthModal must be used within an AuthModalProvider")
  }
  return context
}
