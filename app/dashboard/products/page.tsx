import type { Metadata } from "next"
import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { getUserProducts } from "@/db/queries/users/get-user-products"
import { getCurrentUserProfile } from "@/db/queries/users/get-profile"
import { DashboardNav } from "@/components/dashboard/dashboard-nav"
import { DashboardSignInPrompt } from "@/components/dashboard/dashboard-sign-in-prompt"
import { ProductsList } from "@/components/dashboard/products-list"
import { LaunchPackNotice } from "@/components/dashboard/launch-pack-notice"
import { ROUTES } from "@/constants/routes"
import { SITE_CONFIG } from "@/constants/site"
import {
  getListingLinkReturnPath,
  type ListingLinkParams,
} from "@/utils/dashboard/return-path"
import { dashboardPageContainer } from "@/utils/dashboard/styles"

export const metadata: Metadata = {
  title: `My Products — ${SITE_CONFIG.name}`,
  description:
    "Manage and track performance for your showcased developer products and applications.",
  robots: {
    index: false,
    follow: false,
  },
}

const DashboardProductsPage = async ({
  searchParams,
}: {
  searchParams: Promise<ListingLinkParams>
}) => {
  const reqHeaders = await headers()
  const session = await auth.api.getSession({
    headers: reqHeaders,
  })

  if (!session?.user?.id) {
    const returnPath = getListingLinkReturnPath(
      ROUTES.DASHBOARD_PRODUCTS,
      await searchParams
    )
    if (!returnPath) redirect(ROUTES.HOME)

    return <DashboardSignInPrompt returnPath={returnPath} />
  }

  const [products, profile] = await Promise.all([
    getUserProducts(session.user.id),
    getCurrentUserProfile(session.user.id),
  ])

  return (
    <div className={dashboardPageContainer}>
      <DashboardNav activeTab="products" username={profile?.username} />
      <LaunchPackNotice userId={session.user.id} />
      <ProductsList products={products} />
    </div>
  )
}

export default DashboardProductsPage
