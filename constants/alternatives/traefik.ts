import { PRICING } from "@/constants/plans"
import { ROUTES } from "@/constants/routes"
import type { CuratedAlternatives } from "@/types/alternatives"

export const TRAEFIK_ALTERNATIVES: CuratedAlternatives = {
  toolSlug: "traefik",
  toolName: "Traefik",
  profile: {
    websiteUrl: "https://traefik.io/traefik",
    bestFor:
      "An open-source reverse proxy, load balancer and ingress controller that finds services and updates routes by itself.",
    license: "Open Source",
    pricing: PRICING.OPEN_SOURCE,
    platforms: "Docker, Kubernetes, Linux",
  },
  intro:
    "Traefik watches Docker, Kubernetes, Consul and other providers, then updates routes when services change. It is MIT licensed, ships as a single Go binary and gets certificates from Let's Encrypt. People leave it for a shorter config on one server (Caddy), detailed control of TCP and HTTP load balancing (HAProxy), a proxy driven by a control plane (Envoy), static files and caching in the same server (NGINX), or API plugins (Kong).",
  quickPick: {
    label: "Quick answer",
    lines: [
      "For one server or a few sites, pick Caddy: HTTPS is on by default and the config is short. For heavy TCP and HTTP load balancing, pick HAProxy.",
      "On Kubernetes, look at Envoy Gateway or Kong. If routes must follow Docker labels, staying on Traefik is usually less work than replacing it.",
    ],
  },
  stickWith: [
    "Containers start and stop often, and routes should follow their Docker labels or Kubernetes resources.",
    "You are leaving ingress-nginx: Traefik has a provider that reads its annotations.",
    "One Traefik instance handles your Let's Encrypt certificates, or cert-manager does it in your cluster.",
  ],
  switchWhen: [
    "You run several instances and want them to share Let's Encrypt certificates. Traefik's docs send you to its paid edition or cert-manager, while Caddy instances can share one storage.",
    "Your routes rarely change, so label discovery adds moving parts and access to the Docker socket that you don't need.",
    "You need a web application firewall, HTTP caching or distributed rate limiting, which Traefik lists under its commercial Hub API Gateway.",
  ],
  factsCheckedOn: "2026-12-22",
  alternatives: [
    {
      name: "Caddy",
      websiteUrl: "https://caddyserver.com",
      bestFor:
        "A web server and reverse proxy with HTTPS on by default, configured with a short Caddyfile or a JSON API.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Linux, macOS, Windows",
      tags: ["Automatic HTTPS", "Simple config"],
    },
    {
      name: "HAProxy",
      websiteUrl: "https://www.haproxy.org",
      bestFor:
        "A TCP and HTTP load balancer for very high traffic, with a separate Kubernetes ingress controller.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Linux, Kubernetes",
      tags: ["Load balancing", "High traffic"],
    },
    {
      name: "Envoy",
      websiteUrl: "https://www.envoyproxy.io",
      bestFor:
        "A C++ edge and service proxy that takes live config from a control plane, such as Envoy Gateway on Kubernetes.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Linux, macOS, Docker, Kubernetes",
      tags: ["Service mesh", "Gateway API"],
    },
    {
      name: "NGINX",
      websiteUrl: "https://nginx.org",
      toolSlug: "nginx",
      bestFor:
        "A web server, reverse proxy and content cache for routes that rarely change, set up in config files.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Linux, Self-hosted",
      tags: ["Static files", "Caching"],
    },
    {
      name: "Kong Gateway",
      websiteUrl: "https://developer.konghq.com/gateway/",
      bestFor:
        "An API gateway with plugins for authentication, rate limiting and transformations, on an Apache 2.0 core.",
      license: "Open Source",
      pricing: PRICING.FREEMIUM,
      platforms: "Linux, Docker, Kubernetes",
      tags: ["API gateway", "Plugins"],
    },
  ],
  competitorVerdicts: {
    heading: "What replaces Traefik's routing and certificates",
    subtitle: "Where routes and TLS certificates come from in each option.",
    items: [
      {
        name: "Caddy",
        verdict:
          "Routes come from a Caddyfile or the JSON API. Certificates are issued and renewed by default, and instances with the same storage share them.",
      },
      {
        name: "HAProxy",
        verdict:
          "Routes are frontends and backends in a config file. It can request Let's Encrypt certificates itself through an acme section, which you set up.",
      },
      {
        name: "Envoy",
        verdict:
          "Routes come from a config file or a control plane. With Envoy Gateway they are Kubernetes Gateway API resources, and cert-manager can supply the certificates.",
      },
      {
        name: "NGINX",
        verdict:
          "Routes are server blocks you edit and reload. An official ACME module can manage certificates. On Kubernetes, NGINX Gateway Fabric implements the Gateway API.",
      },
      {
        name: "Kong Gateway",
        verdict:
          "Routes are services and routes set through an API or a config file, and an ACME plugin handles certificates. The official open-source Docker image was at 3.9 when we checked, while Kong's install page offered Enterprise 3.17.",
      },
    ],
  },
  extraFaqs: [
    {
      question: "Is Traefik free?",
      answer:
        "Yes. Traefik Proxy is open source under the MIT license. Traefik Hub API Gateway and API Management are commercial, and Traefik's pricing page asks you to request a quote instead of listing prices.",
    },
    {
      question: "Can Traefik replace ingress-nginx?",
      answer:
        "Yes, for many setups. The community ingress-nginx controller was retired in March 2026, and Traefik has a provider that reads ingress-nginx annotations. Check that it supports the annotations you use before you move.",
    },
  ],
  relatedNote: {
    heading: "NGINX vs Traefik",
    body: "Still deciding between the two? The head-to-head covers config files against label discovery, and when each one fits.",
    links: [
      {
        label: "Compare NGINX vs Traefik →",
        href: ROUTES.COMPARE("nginx-vs-traefik"),
      },
      {
        label: "See all NGINX alternatives →",
        href: ROUTES.ALTERNATIVES("nginx"),
      },
    ],
  },
}
