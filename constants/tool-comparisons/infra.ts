import type { ToolPairNotes } from "@/types/alternatives"

export const DOCKER_PAIRS: ToolPairNotes = {
  podman: {
    verdict:
      "Podman runs the same OCI images with a near-identical CLI but has no central daemon and runs rootless by default. Docker has the larger ecosystem: Docker Desktop, Compose, Hub and Build Cloud.",
    chooseTool: [
      "Your team uses Docker Desktop, Compose files or Docker Hub automation every day.",
      "CI and documentation assume the Docker socket and daemon.",
    ],
    chooseAlternative: [
      "You want daemonless, rootless containers on shared or locked-down Linux hosts.",
      "You want Kubernetes-style pods locally or systemd integration through Quadlet.",
    ],
  },
  containerd: {
    verdict:
      "containerd is the runtime that sits underneath Docker Engine and most Kubernetes clusters. Docker adds the developer tooling on top: build, Compose, a friendly CLI and Desktop.",
    chooseTool: [
      "Developers build and run containers by hand on laptops and CI runners.",
      "You need image builds, Compose and a full developer workflow.",
    ],
    chooseAlternative: [
      "You only need a container runtime for Kubernetes nodes (CRI).",
      "You want the smallest runtime surface without the Docker daemon.",
    ],
  },
  orbstack: {
    verdict:
      "OrbStack replaces Docker Desktop on macOS and runs the same Docker CLI and images, with lower memory use, fast startup and built-in Linux machines. Docker Desktop runs on macOS, Windows and Linux and ships extensions and Docker's own subscriptions.",
    chooseTool: [
      "Your team works across Windows, Linux and macOS and wants one desktop app.",
      "Your organisation already pays for a Docker subscription.",
    ],
    chooseAlternative: [
      "You develop on a Mac and want faster file sharing and lower battery and RAM use.",
      "You want lightweight Linux VMs next to your containers.",
    ],
  },
  colima: {
    verdict:
      "Colima is a free, open-source command-line VM that provides a Docker (or containerd) runtime on macOS and Linux. Docker Desktop adds a GUI, extensions and vendor support under its subscription terms.",
    chooseTool: [
      "You want a GUI, extensions and vendor support.",
      "Your team is on Windows as well as macOS.",
    ],
    chooseAlternative: [
      "You want a free, scriptable Docker runtime on macOS without Docker Desktop licensing.",
      "You are happy configuring CPU, memory and the runtime from the terminal.",
    ],
  },
}

export const REDIS_PAIRS: ToolPairNotes = {
  valkey: {
    verdict:
      "Valkey is the Linux Foundation fork of Redis 7.2 under the BSD licence, with the same protocol and commands for most workloads. Redis continues with new features such as Redis Stack modules, under its own licences, including AGPLv3 since Redis 8.",
    chooseTool: [
      "You rely on Redis Stack features such as search, JSON or time series, or on Redis Cloud.",
      "Your licence review already approved Redis.",
    ],
    chooseAlternative: [
      "You want a permissively licensed drop-in for caching, sessions and queues.",
      "Your cloud provider offers managed Valkey at a lower price than managed Redis.",
    ],
  },
  memcached: {
    verdict:
      "Memcached is a simple, multithreaded key-value cache. Redis adds rich data structures (lists, sets, sorted sets, streams), persistence, replication and pub/sub.",
    chooseTool: [
      "You need data structures, persistence, pub/sub or queues as well as caching.",
      "You want one in-memory store for sessions, rate limits and leaderboards.",
    ],
    chooseAlternative: [
      "You only need a volatile cache of strings or blobs.",
      "You want very simple multithreaded scaling on large cache nodes.",
    ],
  },
  dragonfly: {
    verdict:
      "Dragonfly is a multithreaded, Redis- and Memcached-compatible store designed to use every core of one large machine. Redis is single-threaded per shard and scales out with clustering, with a far larger ecosystem.",
    chooseTool: [
      "You need the full Redis module ecosystem or a mature cluster mode.",
      "Your workload already scales well across Redis shards.",
    ],
    chooseAlternative: [
      "One Redis instance is CPU-bound and you would rather scale up than shard.",
      "You can accept Dragonfly's source-available BSL licence.",
    ],
  },
  keydb: {
    verdict:
      "KeyDB is a multithreaded fork of Redis with active-active replication between replicas. Redis has a much more active release cadence and ecosystem.",
    chooseTool: [
      "You want ongoing feature releases, Redis Stack and managed offerings.",
      "Compatibility with the latest Redis commands matters.",
    ],
    chooseAlternative: [
      "You need active-active replicas that both accept writes.",
      "You want multithreading in a Redis fork and accept slower upstream development.",
    ],
  },
}

export const CLOUDFLARE_PAIRS: ToolPairNotes = {
  fastly: {
    verdict:
      "Fastly is a programmable CDN known for instant purging, VCL and Compute (WebAssembly) at the edge. Cloudflare bundles CDN, DNS, DDoS protection, Zero Trust and Workers, with a generous free plan.",
    chooseTool: [
      "You want CDN, DNS, security and serverless in one account, starting free.",
      "You build on Workers, R2, D1 or Durable Objects.",
    ],
    chooseAlternative: [
      "You need fine-grained cache control and near-instant purges for media or news sites.",
      "You want WebAssembly-based edge compute with enterprise support contracts.",
    ],
  },
  "amazon-cloudfront": {
    verdict:
      "Amazon CloudFront is AWS's CDN, tightly integrated with S3, ALB, Lambda@Edge and AWS billing. Cloudflare is provider-neutral and adds DNS, security and Workers on a flat-priced plan.",
    chooseTool: [
      "Your origin is spread across providers, or you want flat pricing without per-GB egress charges.",
      "You want DDoS protection, WAF and DNS included.",
    ],
    chooseAlternative: [
      "Your stack already lives in AWS and you want IAM, S3 origins and one bill.",
      "You use Lambda@Edge or CloudFront Functions in existing infrastructure.",
    ],
  },
  akamai: {
    verdict:
      "Akamai is the oldest large CDN and security provider, sold mostly through enterprise contracts. Cloudflare offers self-serve plans from free to enterprise, with a developer platform on top.",
    chooseTool: [
      "You want self-serve onboarding, transparent plans and a developer platform.",
      "You are a startup or mid-size team without an enterprise procurement process.",
    ],
    chooseAlternative: [
      "You are a large enterprise that needs managed services and long-term contracts.",
      "You need Akamai-specific media delivery or security products.",
    ],
  },
  bunnynet: {
    verdict:
      "Bunny.net is a low-cost, pay-as-you-go CDN with storage, video streaming and edge scripting. Cloudflare covers more ground (DNS, Zero Trust, WAF, Workers) and has a free plan with no bandwidth bill.",
    chooseTool: [
      "You need security features and serverless alongside the CDN.",
      "You want unmetered bandwidth on the free or Pro plans.",
    ],
    chooseAlternative: [
      "You want simple per-GB pricing for static assets and video.",
      "You need built-in storage zones and video streaming at a low cost.",
    ],
  },
}

export const VERCEL_PAIRS: ToolPairNotes = {
  netlify: {
    verdict:
      "Netlify pioneered Git-based Jamstack hosting and supports many frameworks with functions, forms and edge functions. Vercel builds Next.js and gives it first-class support, with preview deployments and fluid compute.",
    chooseTool: [
      "You build with Next.js and want features such as ISR and middleware to work on day one.",
      "You want Vercel's preview comments, analytics and v0 integration.",
    ],
    chooseAlternative: [
      "You use Astro, Hugo, Gatsby or other frameworks and want framework-neutral hosting.",
      "You want built-in forms and identity for marketing sites.",
    ],
  },
  cloudflare: {
    verdict:
      "Cloudflare Workers and Pages run code on Cloudflare's edge network with very low cold starts and inexpensive bandwidth. Vercel offers a more managed developer experience centred on Next.js.",
    chooseTool: [
      "You want zero-config Next.js hosting and preview deployments with little setup.",
      "Your team values Vercel's dashboard and integrations over raw cost.",
    ],
    chooseAlternative: [
      "You want low cost at scale and edge execution close to users.",
      "You also use R2, D1, KV or Durable Objects (Next.js runs through OpenNext).",
    ],
  },
  render: {
    verdict:
      "Render hosts long-running web services, background workers, cron jobs and managed Postgres alongside static sites. Vercel focuses on frontend frameworks and serverless functions.",
    chooseTool: [
      "Your app is a frontend or Next.js project that fits serverless functions.",
      "You want edge middleware and per-branch previews out of the box.",
    ],
    chooseAlternative: [
      "You need always-on servers, WebSockets, workers or a managed database next to your app.",
      "You deploy Docker images or non-JavaScript back ends.",
    ],
  },
  railway: {
    verdict:
      "Railway deploys any service, database or Docker image from a visual project canvas, with usage-based pricing. Vercel is specialised for frontend frameworks and serverless.",
    chooseTool: [
      "You mainly ship Next.js or other frontend apps.",
      "You want Vercel's CDN, edge features and preview workflow.",
    ],
    chooseAlternative: [
      "You run back ends, workers, Postgres or Redis together in one project.",
      "You want to deploy long-running containers with simple usage-based billing.",
    ],
  },
}

export const GITHUB_PAIRS: ToolPairNotes = {
  gitlab: {
    verdict:
      "GitLab is a single DevSecOps application with built-in CI/CD, registry, security scanning and planning, available as SaaS or self-managed. GitHub has the largest developer community and open-source ecosystem, with Actions and Copilot.",
    chooseTool: [
      "You want open-source visibility, community contributions and the Actions marketplace.",
      "Your developers already live in GitHub and use Copilot.",
    ],
    chooseAlternative: [
      "You want one self-hosted platform for code, CI/CD, security and planning.",
      "You need a self-managed edition with the free Community Edition as a base.",
    ],
  },
  bitbucket: {
    verdict:
      "Bitbucket is Atlassian's Git hosting with Pipelines and close integration with Jira and Confluence. GitHub has a broader ecosystem and community.",
    chooseTool: [
      "You want the biggest integration marketplace and open-source reach.",
      "You prefer GitHub Actions and Copilot.",
    ],
    chooseAlternative: [
      "Your team plans work in Jira and documents in Confluence.",
      "You want an Atlassian bundle under one admin and billing.",
    ],
  },
  gitea: {
    verdict:
      "Gitea is a lightweight, self-hosted Git service written in Go, with pull requests, issues, packages and Actions-compatible CI. GitHub is a hosted platform with far more features and integrations.",
    chooseTool: [
      "You want a managed service with no servers to maintain.",
      "Community, discovery and integrations matter for your project.",
    ],
    chooseAlternative: [
      "You must self-host code on your own hardware with minimal resources.",
      "You want an MIT-licensed forge you control fully.",
    ],
    extraRows: [
      {
        label: "Hosting model",
        toolValue: "Managed cloud (github.com) or Enterprise Server",
        alternativeValue: "Self-hosted (single Go binary / Docker) or Gitea Cloud",
      },
      {
        label: "Resource footprint",
        toolValue: "Managed SaaS (Enterprise Server requires dedicated VMs)",
        alternativeValue: "Runs on small VPS or Raspberry Pi (~100–200 MB RAM)",
      },
      {
        label: "CI/CD runner",
        toolValue: "GitHub Actions (2,000 free mins/mo on private repos)",
        alternativeValue: "Gitea Actions (GitHub Actions-compatible YAML)",
      },
      {
        label: "Open-source license",
        toolValue: "Proprietary",
        alternativeValue: "MIT License",
      },
    ],
  },
  "azure-devops": {
    verdict:
      "Azure DevOps bundles Repos, Pipelines, Boards, Test Plans and Artifacts for Microsoft-centric enterprises. GitHub, also owned by Microsoft, is where new developer features such as Copilot land first.",
    chooseTool: [
      "You want modern pull-request workflows, Actions and Copilot.",
      "You collaborate with open-source contributors.",
    ],
    chooseAlternative: [
      "Your organisation already standardised on Azure Boards, Pipelines and Test Plans.",
      "You need tight integration with Azure and Active Directory-based processes.",
    ],
  },
}

export const TERRAFORM_PAIRS: ToolPairNotes = {
  opentofu: {
    verdict:
      "OpenTofu is the community fork of Terraform created after HashiCorp moved Terraform to the Business Source License in 2023. It is MPL-2.0 licensed under the Linux Foundation, reads the same HCL and works with the same providers and modules, and has added features such as state encryption.",
    chooseTool: [
      "You use HCP Terraform, Terraform Enterprise or Sentinel policies.",
      "You want the vendor-supported tool from HashiCorp, now part of IBM.",
    ],
    chooseAlternative: [
      "You need an OSI open-source licence or build a product on top of the tool.",
      "You want community governance and features such as built-in state encryption.",
    ],
  },
  pulumi: {
    verdict:
      "Terraform describes infrastructure in declarative HCL. Pulumi uses TypeScript, Python, Go, C# or Java, so you get loops, functions, packages and unit tests from a real language, with an Apache-2.0 engine and the hosted Pulumi Cloud.",
    chooseTool: [
      "Your team prefers a declarative configuration language that operations staff can read.",
      "You rely on the Terraform Registry's modules and the largest provider ecosystem.",
    ],
    chooseAlternative: [
      "Your developers want to define infrastructure in the language they already use.",
      "You want to unit test infrastructure code and share it as normal packages.",
    ],
  },
}

export const DATADOG_PAIRS: ToolPairNotes = {
  grafana: {
    verdict:
      "Datadog is a single commercial SaaS that collects and stores metrics, traces and logs, priced per host and per GB. Grafana is AGPL-licensed dashboards plus the Loki, Tempo and Mimir backends, which you can self-host or use on Grafana Cloud with a free tier.",
    chooseTool: [
      "You want one vendor for infrastructure, APM, logs, RUM and security with little setup.",
      "Your team values ready-made integrations and dashboards over running its own stack.",
    ],
    chooseAlternative: [
      "You want open-source, OpenTelemetry-based observability you can self-host.",
      "You need to control costs for high volumes of metrics and logs.",
    ],
  },
  "new-relic": {
    verdict:
      "Datadog and New Relic are both full observability platforms. Datadog charges per host and per product, while New Relic charges for data ingested and full platform users, with a free tier of 100 GB a month and one full user.",
    chooseTool: [
      "You want the broadest catalogue of integrations and security products.",
      "Your infrastructure has few hosts but many products in use.",
    ],
    chooseAlternative: [
      "You want pricing based on data and users rather than hosts.",
      "You want a free tier that covers a small production app.",
    ],
  },
}

export const SENTRY_PAIRS: ToolPairNotes = {
  glitchtip: {
    verdict:
      "Sentry is the full platform: errors, tracing, session replay and release health, with code under the Functional Source License. GlitchTip is an MIT-licensed, much lighter server that accepts the same Sentry SDKs and covers errors plus basic uptime and performance.",
    chooseTool: [
      "You want tracing, session replay, release health and suspect commits.",
      "You prefer a managed service with the widest SDK and integration support.",
    ],
    chooseAlternative: [
      "You want an OSI open-source server that is simple to self-host.",
      "You only need error tracking and want to keep using Sentry SDKs.",
    ],
  },
  rollbar: {
    verdict:
      "Sentry covers errors, performance tracing and session replay across most languages. Rollbar focuses on real-time error grouping and deploy tracking, and its free plan also includes a small session replay allowance.",
    chooseTool: [
      "You want error tracking and performance tracing in one product.",
      "You rely on release health and source maps for frontend and mobile apps.",
    ],
    chooseAlternative: [
      "You only need error grouping and deploy tracking with a simple plan.",
      "Your team already uses Rollbar's grouping rules and integrations.",
    ],
  },
  posthog: {
    verdict:
      "Sentry is a specialist in errors and performance with deep SDK support. PostHog adds error tracking to product analytics, session replay and feature flags, so engineers can see how errors affect users and conversions in one place.",
    chooseTool: [
      "Error and performance monitoring is the main job and you need deep stack trace tooling.",
      "You track many platforms, including native mobile and backend services.",
    ],
    chooseAlternative: [
      "You already use PostHog for analytics or replay and want errors in the same tool.",
      "You want to link errors to user sessions, funnels and feature flags.",
    ],
  },
}

export const NETLIFY_PAIRS: ToolPairNotes = {
  cloudflare: {
    verdict:
      "Netlify is a Git-based hosting platform with deploy previews, forms and functions, billed through monthly credits. Cloudflare Workers and Pages run sites and functions on Cloudflare's edge with a large free tier and unmetered bandwidth for static assets.",
    chooseTool: [
      "You want deploy previews, forms and framework adapters with little setup.",
      "Your team already uses Netlify's build plugins and workflow.",
    ],
    chooseAlternative: [
      "Bandwidth or request volume is high and cost matters most.",
      "You want edge storage and databases such as KV, D1 and R2 next to your functions.",
    ],
  },
  render: {
    verdict:
      "Netlify focuses on frontends: static sites, SSR adapters, functions and previews. Render runs full backends too, with long-running web services, background workers, cron jobs and managed Postgres.",
    chooseTool: [
      "Your project is mainly a frontend or Jamstack site.",
      "Per-pull-request previews and built-in forms matter most.",
    ],
    chooseAlternative: [
      "You need always-on servers, workers or WebSockets.",
      "You want your database and app on one platform.",
    ],
  },
}

export const HEROKU_PAIRS: ToolPairNotes = {
  render: {
    verdict:
      "Heroku and Render both deploy web services, workers and managed Postgres from Git. Render has a free tier for small services, Dockerfile and blueprint deploys and an active roadmap, while Heroku offers its add-on marketplace and Salesforce integrations.",
    chooseTool: [
      "You depend on Heroku add-ons, pipelines or Heroku Connect for Salesforce.",
      "Your apps run smoothly and moving would cost more than it saves.",
    ],
    chooseAlternative: [
      "You want a free tier for small services and lower prices as you grow.",
      "You prefer infrastructure as code through Render blueprints.",
    ],
  },
  railway: {
    verdict:
      "Heroku prices dynos and add-ons per plan. Railway bills by actual CPU, memory and storage use and deploys apps and databases together on a visual canvas.",
    chooseTool: [
      "You want fixed monthly prices per dyno and a mature add-on marketplace.",
      "Your team relies on Heroku review apps and pipelines.",
    ],
    chooseAlternative: [
      "Your apps are idle much of the time and usage-based billing is cheaper.",
      "You want to spin up databases, queues and services in one project quickly.",
    ],
  },
  flyio: {
    verdict:
      "Heroku runs apps in a single region per app with managed add-ons. Fly.io runs apps as lightweight VMs in many regions close to users, with private networking and volumes.",
    chooseTool: [
      "You want a fully managed platform with minimal infrastructure decisions.",
      "One region is enough for your users.",
    ],
    chooseAlternative: [
      "Latency matters and you want to run the app near users worldwide.",
      "You want more control over machines, volumes and networking.",
    ],
  },
}

export const NGINX_PAIRS: ToolPairNotes = {
  caddy: {
    verdict:
      "NGINX is the long-standing, highly tuned web server and proxy with a large module ecosystem. Caddy is a Go server that gets and renews HTTPS certificates automatically and needs a much shorter config.",
    chooseTool: [
      "You need maximum performance tuning and mature modules.",
      "Your team already maintains NGINX configs and runbooks.",
    ],
    chooseAlternative: [
      "You want automatic HTTPS with almost no configuration.",
      "You run a few sites or services and value a simple, readable config.",
    ],
  },
  traefik: {
    verdict:
      "NGINX is configured with static files that you reload. Traefik discovers services from Docker, Kubernetes and other providers and updates routes and certificates automatically.",
    metaTitle: "NGINX vs Traefik (2026): Config, Docker & Alternatives",
    metaDescription:
      "NGINX vs Traefik (2026): config, Docker auto-discovery, and the best Traefik alternatives.",
    chooseTool: [
      "Your routes change rarely and you want a fast, proven server.",
      "You also need static file serving and HTTP caching.",
    ],
    chooseAlternative: [
      "Containers come and go and routes should follow them automatically.",
      "You need a maintained Kubernetes ingress or Gateway API controller.",
    ],
    alternativesSection: {
      heading: "Traefik alternatives (if neither fits)",
      subtitle:
        "Three established proxies when static NGINX configs feel rigid and Traefik's dynamic label routing is more than you need.",
      items: [
        {
          name: "Caddy",
          summary:
            "Automatic HTTPS certificates by default with a short Caddyfile, suited to single-host and small Docker setups without Traefik's label routing.",
          docsUrl: "https://caddyserver.com/docs/",
          docsLabel: "Caddy docs ↗",
          internalCompareSlug: "caddy-vs-nginx",
          internalCompareLabel: "Compare with NGINX →",
        },
        {
          name: "HAProxy",
          summary:
            "Dedicated TCP and HTTP load balancer with detailed health checks, stick tables, and live stats when predictable routing matters more than auto-discovery.",
          docsUrl: "https://docs.haproxy.org/",
          docsLabel: "HAProxy docs ↗",
          internalCompareSlug: "haproxy-vs-nginx",
          internalCompareLabel: "Compare with NGINX →",
        },
        {
          name: "Envoy",
          summary:
            "Programmable C++ edge and service proxy built for xDS dynamic control planes and Kubernetes service meshes rather than standalone Docker hosts.",
          docsUrl: "https://www.envoyproxy.io/docs",
          docsLabel: "Envoy docs ↗",
        },
      ],
    },
  },
  haproxy: {
    verdict:
      "NGINX is a web server that also proxies and load balances. HAProxy is a dedicated TCP and HTTP load balancer with very detailed health checks, stats and traffic control.",
    chooseTool: [
      "You need a web server, cache and reverse proxy in one process.",
      "You serve static files directly to users.",
    ],
    chooseAlternative: [
      "Load balancing is the main job and you need fine-grained traffic control.",
      "You balance TCP services such as databases as well as HTTP.",
    ],
  },
}

export const KUBERNETES_PAIRS: ToolPairNotes = {
  nomad: {
    verdict:
      "Kubernetes is the standard orchestrator with a huge ecosystem and managed services on every cloud. Nomad is a single binary that schedules containers, VMs and plain executables, and is now under HashiCorp's Business Source License.",
    chooseTool: [
      "You want the largest ecosystem, hiring pool and managed services.",
      "Portability across clouds and vendors matters.",
    ],
    chooseAlternative: [
      "You want a simpler scheduler that a small team can run.",
      "You need to schedule non-container workloads alongside containers.",
    ],
  },
  "docker-swarm": {
    verdict:
      "Kubernetes handles large, multi-team platforms with autoscaling, operators and rich networking. Docker Swarm is built into Docker Engine and runs Compose-style stacks across a few machines with very little setup.",
    chooseTool: [
      "You run many services and need autoscaling and a large ecosystem.",
      "You use managed Kubernetes on a cloud provider.",
    ],
    chooseAlternative: [
      "You run a small number of services on a few servers.",
      "Your team already uses Docker Compose and wants the simplest step up.",
    ],
  },
  "amazon-ecs": {
    verdict:
      "Kubernetes (or EKS on AWS) gives portable, standard orchestration. Amazon ECS is AWS's own scheduler, with no control plane to run, deep IAM integration and Fargate for serverless containers.",
    chooseTool: [
      "You want portability across clouds or on-premises.",
      "You rely on Kubernetes tools such as Helm, operators and Argo CD.",
    ],
    chooseAlternative: [
      "You are committed to AWS and want the least operational work.",
      "You want IAM, load balancers and Fargate integrated out of the box.",
    ],
  },
}
