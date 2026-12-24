import { PRICING } from "@/constants/plans"
import type { CuratedAlternatives } from "@/types/alternatives"

export const NGINX_ALTERNATIVES: CuratedAlternatives = {
  toolSlug: "nginx",
  toolName: "NGINX",
  profile: {
    websiteUrl: "https://nginx.org",
    bestFor:
      "An open-source web server, reverse proxy, load balancer and HTTP cache, with NGINX Plus as F5's paid edition.",
    license: "Open Source",
    pricing: PRICING.OPEN_SOURCE,
    platforms: "Linux, Self-hosted",
  },
  intro:
    "NGINX serves static files and sits in front of apps as a reverse proxy, load balancer and cache, configured with declarative blocks. Certificates, service discovery and dynamic config are left to you. People look elsewhere for automatic HTTPS and a short config (Caddy), routing that updates itself from Docker or Kubernetes labels (Traefik), high-performance load balancing (HAProxy), or a proxy built for service meshes and gateways (Envoy). On Kubernetes, the community ingress-nginx controller was retired in March 2026.",
  stickWith: [
    "Your configs, modules and runbooks are built around NGINX and work well.",
    "You need fast static file serving and caching on your own servers.",
    "You want vendor support and extra features through NGINX Plus.",
  ],
  switchWhen: [
    "You want HTTPS certificates issued and renewed automatically with almost no config (Caddy).",
    "Services come and go in Docker or Kubernetes and routes should follow them (Traefik).",
    "You run ingress-nginx on Kubernetes and need a maintained controller or Gateway API (Traefik, Envoy Gateway).",
  ],
  factsCheckedOn: "2026-11-30",
  alternatives: [
    {
      name: "Caddy",
      websiteUrl: "https://caddyserver.com",
      bestFor:
        "A Go web server and reverse proxy with automatic HTTPS and a short Caddyfile config.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Linux, macOS, Windows",
      tags: ["Automatic HTTPS", "Simple config"],
    },
    {
      name: "Traefik",
      websiteUrl: "https://traefik.io/traefik",
      toolSlug: "traefik",
      bestFor:
        "A cloud-native reverse proxy and Kubernetes ingress that configures routes from Docker and Kubernetes labels.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Docker, Kubernetes",
      tags: ["Kubernetes ingress", "Auto discovery"],
    },
    {
      name: "HAProxy",
      websiteUrl: "https://www.haproxy.org",
      bestFor:
        "A high-performance TCP and HTTP load balancer used in front of large, high-traffic services.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Linux",
      tags: ["Load balancing", "Performance"],
    },
    {
      name: "Envoy",
      websiteUrl: "https://www.envoyproxy.io",
      bestFor:
        "A CNCF proxy for service meshes and API gateways, with Envoy Gateway implementing the Kubernetes Gateway API.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Linux, Kubernetes",
      tags: ["Service mesh", "Gateway API"],
    },
    {
      name: "Apache HTTP Server",
      websiteUrl: "https://httpd.apache.org",
      bestFor:
        "The long-standing modular web server, with .htaccess support common on shared hosting.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Linux, Windows",
      tags: ["Modules", "Shared hosting"],
    },
    {
      name: "Cloudflare",
      websiteUrl: "https://www.cloudflare.com",
      toolSlug: "cloudflare",
      bestFor:
        "A managed edge in front of your origin for TLS, caching, load balancing and DDoS protection.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Edge",
      tags: ["CDN", "Managed"],
    },
  ],
}
