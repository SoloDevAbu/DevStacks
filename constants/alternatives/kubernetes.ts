import { PRICING } from "@/constants/plans"
import type { CuratedAlternatives } from "@/types/alternatives"

export const KUBERNETES_ALTERNATIVES: CuratedAlternatives = {
  toolSlug: "kubernetes",
  toolName: "Kubernetes",
  profile: {
    websiteUrl: "https://kubernetes.io",
    bestFor:
      "The standard open-source container orchestrator, run yourself or as EKS, GKE, AKS and other managed services.",
    license: "Open Source",
    pricing: PRICING.OPEN_SOURCE,
    platforms: "Linux, Cloud, Self-hosted",
  },
  intro:
    "Kubernetes schedules containers across a cluster, keeps them running and rolls out changes from declarative manifests, with a huge ecosystem of operators and tools. That power comes with real operational cost for small teams. Alternatives trade flexibility for simplicity: serverless containers that scale to zero (Google Cloud Run, Azure Container Apps), a managed scheduler inside AWS (Amazon ECS), a single-binary orchestrator for containers and non-container jobs (Nomad), Docker's built-in clustering (Docker Swarm), or a lightweight Kubernetes distribution for edge and small clusters (k3s).",
  stickWith: [
    "You run many services across teams and need a common platform with strong ecosystem support.",
    "Portability across clouds and on-premises matters to you.",
    "Your team already has the skills to operate clusters, or uses a managed service.",
  ],
  switchWhen: [
    "You run a handful of stateless services and want no cluster to manage (Cloud Run, Azure Container Apps).",
    "You are all-in on AWS and want a simpler managed scheduler (Amazon ECS).",
    "You want one small binary that schedules containers, VMs and plain executables (Nomad).",
  ],
  factsCheckedOn: "2026-11-30",
  alternatives: [
    {
      name: "Google Cloud Run",
      websiteUrl: "https://cloud.google.com/run",
      bestFor:
        "Serverless containers that scale to zero, billed per request and compute time.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Google Cloud",
      tags: ["Serverless", "Scale to zero"],
    },
    {
      name: "Amazon ECS",
      websiteUrl: "https://aws.amazon.com/ecs",
      bestFor:
        "AWS's managed container scheduler on EC2 or Fargate, with no control plane to run.",
      license: "Commercial",
      pricing: PRICING.PAID,
      platforms: "AWS",
      tags: ["AWS", "Fargate"],
    },
    {
      name: "Azure Container Apps",
      websiteUrl: "https://azure.microsoft.com/products/container-apps",
      bestFor:
        "Serverless containers on Azure with autoscaling, Dapr integration and a monthly free grant.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Azure",
      tags: ["Serverless", "Azure"],
    },
    {
      name: "Nomad",
      websiteUrl: "https://www.nomadproject.io",
      bestFor:
        "A single-binary scheduler for containers, VMs and plain executables, now under the Business Source License.",
      license: "Source Available",
      pricing: PRICING.FREEMIUM,
      platforms: "Linux, Windows, macOS",
      tags: ["Simple", "Mixed workloads"],
    },
    {
      name: "Docker Swarm",
      websiteUrl: "https://docs.docker.com/engine/swarm",
      bestFor:
        "Clustering built into Docker Engine, using Compose-style stack files for small setups.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Linux",
      tags: ["Docker", "Simple"],
    },
    {
      name: "k3s",
      websiteUrl: "https://k3s.io",
      bestFor:
        "A lightweight, certified Kubernetes distribution for edge devices, home labs and small clusters.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Linux, ARM",
      tags: ["Lightweight", "Edge"],
    },
  ],
}
