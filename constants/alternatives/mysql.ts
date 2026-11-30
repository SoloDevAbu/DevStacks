import { PRICING } from "@/constants/plans"
import type { CuratedAlternatives } from "@/types/alternatives"

export const MYSQL_ALTERNATIVES: CuratedAlternatives = {
  toolSlug: "mysql",
  toolName: "MySQL",
  profile: {
    websiteUrl: "https://www.mysql.com",
    bestFor:
      "A widely used open-source relational database from Oracle, GPLv2 in its Community Edition.",
    license: "Open Source",
    pricing: PRICING.OPEN_SOURCE,
    platforms: "Linux, macOS, Windows, Cloud",
  },
  intro:
    "MySQL is one of the most deployed relational databases, supported by nearly every host, framework and CMS. Oracle develops it, with an Enterprise Edition and the HeatWave cloud service alongside the GPL Community Edition. Teams move for richer SQL, extensions and JSON support (PostgreSQL), a community-governed fork that stays close to MySQL (MariaDB), managed MySQL-compatible clusters that scale (PlanetScale, TiDB, Aurora), or an embedded database with no server at all (SQLite).",
  stickWith: [
    "Your app, ORM and hosting are built around MySQL and work well.",
    "Your workload is read-heavy web traffic where MySQL replication performs well.",
    "You use tools such as WordPress or Magento that expect MySQL.",
  ],
  switchWhen: [
    "You want richer SQL, extensions such as PostGIS and pgvector, or stronger JSON support (PostgreSQL).",
    "You prefer a community-governed project over an Oracle-led one (MariaDB).",
    "You need to scale writes horizontally without sharding by hand (PlanetScale, TiDB).",
  ],
  factsCheckedOn: "2026-11-30",
  alternatives: [
    {
      name: "PostgreSQL",
      websiteUrl: "https://www.postgresql.org",
      toolSlug: "postgresql",
      bestFor:
        "An open-source relational database with advanced SQL, rich types and a large extension ecosystem.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Linux, macOS, Windows, Cloud",
      tags: ["Extensions", "Advanced SQL"],
    },
    {
      name: "MariaDB",
      websiteUrl: "https://mariadb.org",
      bestFor:
        "A community fork of MySQL by its original creators, largely compatible with MySQL clients and tools.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Linux, macOS, Windows",
      tags: ["MySQL compatible", "Community"],
    },
    {
      name: "PlanetScale",
      websiteUrl: "https://planetscale.com",
      bestFor:
        "Managed MySQL built on Vitess, plus Postgres, with branching and deploy requests for schema changes.",
      license: "Commercial",
      pricing: PRICING.PAID,
      platforms: "AWS, GCP",
      tags: ["Vitess", "Schema branching"],
    },
    {
      name: "TiDB",
      websiteUrl: "https://www.pingcap.com",
      bestFor:
        "A distributed, MySQL-compatible SQL database that scales horizontally, open source or as TiDB Cloud.",
      license: "Open Source",
      pricing: PRICING.FREEMIUM,
      platforms: "Cloud, Self-hosted",
      tags: ["Distributed", "MySQL compatible"],
    },
    {
      name: "Amazon Aurora MySQL",
      websiteUrl: "https://aws.amazon.com/rds/aurora",
      bestFor:
        "AWS's MySQL-compatible managed database with shared storage, replicas and serverless capacity.",
      license: "Commercial",
      pricing: PRICING.PAID,
      platforms: "AWS",
      tags: ["AWS", "Managed"],
    },
    {
      name: "SQLite",
      websiteUrl: "https://sqlite.org",
      bestFor:
        "A serverless, embedded SQL database in a single file, for local apps, edge and small sites.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Embedded",
      tags: ["Embedded", "Zero config"],
    },
  ],
}
