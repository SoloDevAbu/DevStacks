export interface BlogListEntry {
  id: string
  slug: string
  title: string
  excerpt: string | null
  metaDescription: string | null
  coverImageUrl: string | null
  readingTimeMinutes: number | null
  publishedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

export interface BlogListItemSummary {
  name: string
  logoUrl: string | null
  websiteUrl: string
}

export interface BlogListSubmitter {
  name: string
  username: string | null
  avatarUrl: string | null
  image: string | null
}

export interface BlogListItem {
  blog: BlogListEntry
  tool?: BlogListItemSummary | null
  product?: BlogListItemSummary | null
  submitter?: BlogListSubmitter | null
}

