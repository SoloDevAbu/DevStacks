import {
  Home,
  Wrench,
  Package,
  Users,
  BookOpen,
  LayoutGrid,
  CalendarClock,
  LayoutDashboard,
  Tag,
  type LucideIcon,
} from "lucide-react"
import { ROUTES } from "@/constants/routes"

export type NavItemBadge = {
  text: string
  variant: "hot" | "new" | "neutral"
}

export type NavItem = {
  name: string
  icon: LucideIcon
  href: string
  badge?: NavItemBadge
  // Personal pages that search engines have no reason to open.
  isPersonal?: boolean
}

export type NavSection = {
  label: string
  items: NavItem[]
}

export const SIDEBAR_NAV: NavSection[] = [
  {
    label: "Explore",
    items: [
      { name: "Home", icon: Home, href: ROUTES.HOME },
      { name: "Products", icon: Package, href: ROUTES.PRODUCTS },
      { name: "Tools", icon: Wrench, href: ROUTES.TOOLS },
      { name: "Categories", icon: LayoutGrid, href: ROUTES.CATEGORIES },
      { name: "Upcoming", icon: CalendarClock, href: ROUTES.UPCOMING },
    ],
  },
  {
    label: "Community",
    items: [
      { name: "Makers", icon: Users, href: ROUTES.MAKERS },
      {
        name: "Launch Stories",
        icon: BookOpen,
        href: ROUTES.BLOG,
        badge: { text: "NEW", variant: "new" },
      },
    ],
  },
  {
    label: "For makers",
    items: [
      {
        name: "Dashboard",
        icon: LayoutDashboard,
        href: ROUTES.DASHBOARD,
        isPersonal: true,
      },
      { name: "Pricing", icon: Tag, href: ROUTES.PRICING },
    ],
  },
]

export const POPULAR_CATEGORY_COUNT = 6

export type PopularCategory = { name: string; href: string }

export const FEATURED_SPOTLIGHT = {
  name: "Supernova",
  slug: "supernova",
  tagline: "Design system manager for scaling UI components across teams",
  category: "Design System",
  upvotesCount: 389,
  buildsCount: 112,
  pricing: "Freemium",
  verified: true,
  url: "https://supernova.io",
} as const

export const TRENDING_DEVTOOLS = [
  {
    name: "Supabase",
    slug: "supabase",
    category: "BaaS & Postgres",
    buildsCount: 82,
    upvotesCount: 3840,
    letter: "S",
    color: "border-emerald-200 bg-emerald-100 text-emerald-800",
  },
  {
    name: "Vercel",
    slug: "vercel",
    category: "Hosting & Edge",
    buildsCount: 68,
    upvotesCount: 3120,
    letter: "V",
    color: "border-slate-800 bg-slate-900 text-white",
  },
  {
    name: "BetterAuth",
    slug: "betterauth",
    category: "Auth & Security",
    buildsCount: 28,
    upvotesCount: 1420,
    letter: "B",
    color: "border-blue-200 bg-blue-100 text-blue-700",
  },
  {
    name: "PostHog",
    slug: "posthog",
    category: "Product Analytics",
    buildsCount: 44,
    upvotesCount: 2150,
    letter: "P",
    color: "border-amber-200 bg-amber-100 text-amber-800",
  },
] as const
