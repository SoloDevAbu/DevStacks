"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { useHasMounted } from "@/hooks/shared/use-has-mounted"
import { useSession } from "@/lib/auth/client"
import { submitAuthStatusBar } from "@/utils/styles"

export const SubmitAuthBar = ({ onSignIn }: { onSignIn: () => void }) => {
  const { data: session } = useSession()
  // The session can load before React takes over this part of the page, and the server always
  // sends the signed-out version. Matching it first keeps React from rebuilding the whole form.
  const user = useHasMounted() ? session?.user : undefined

  return (
    <div className={submitAuthStatusBar}>
      {user ? (
        <div className="flex items-center gap-3 text-xs text-slate-600">
          <Avatar className="size-6 border border-border">
            {user.image && (
              <AvatarImage src={user.image} alt={user.name || "User"} />
            )}
            <AvatarFallback className="bg-slate-900 text-[10px] text-white">
              {user.name?.slice(0, 2).toUpperCase() || "ME"}
            </AvatarFallback>
          </Avatar>
          <span>
            Submitting as{" "}
            <span className="font-semibold text-slate-900">
              {user.name || user.email}
            </span>
          </span>
        </div>
      ) : (
        <>
          <p className="text-xs text-slate-600">
            Fill out your launch details below — you&apos;ll sign in with Google
            when scheduling.
          </p>
          <Button type="button" variant="outline" size="sm" onClick={onSignIn}>
            Sign in
          </Button>
        </>
      )}
    </div>
  )
}
