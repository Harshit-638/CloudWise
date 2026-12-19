export interface NavItem {
  id: string;
  label: string;
  href: string;
  description: string;
  stageLabel?: string;
}

export interface ServiceModelInfo {
  id: "iaas" | "paas" | "saas";
  acronym: string;
  name: string;
  tagline: string;
  summary: string;
  managementSplit: string;
  managedByCustomer: string[];
  managedByProvider: string[];
  bestFor: string;
  costProfile: string;
}

export interface DeploymentModelInfo {
  id: "public" | "private" | "hybrid" | "community";
  name: string;
  ownership: string;
  summary: string;
  controlLevel: string;
  costModel: string;
  idealFor: string;
}

export interface StageRoadmapItem {
  path: string;
  title: string;
  subtitle: string;
  stage: string;
  commitCheckpoint: string;
  plannedCapabilities: string[];
}

export const CLOUDWISE_CONFIG = {
  project: {
    name: "CloudWise",
    title: "Intelligent Cloud Service Model & Cost Advisor",
    shortDescription:
      "Compare IaaS, PaaS, and SaaS costs, pick the right cloud deployment model, and simulate 24-hour autoscaling behaviour using standard course parameters.",
    student: "Harshit Sharma",
    rollNumber: "2500320100547",
    problemNumber: 2,
    problemStatement: "Problem 2 — CloudWise",
    subject: "Fundamental Cloud Computing (25VA302)",
    stage: "Stage 1 — Foundation",
  },

  /**
   * Official course-wide parameters for Problem 2 (CloudWise).
   * Identical for all students — do not introduce personal variants.
   */
  parameters: {
    targetUtilisation: 0.7,
    targetUtilisationPercent: 70,
    minInstances: 1,
    scaleUpDelayHours: 1,
    monthDurationHours: 720,
  },

  navigation: [
    {
      id: "dashboard",
      label: "Dashboard",
      href: "/",
      description: "Project overview, models, and official parameters",
    },
    {
      id: "advisor",
      label: "Cost Advisor",
      href: "/advisor",
      description: "Workload input, cost comparison, and model recommendation",
      stageLabel: "Stage 2–4",
    },
    {
      id: "simulator",
      label: "Elasticity Simulator",
      href: "/simulator",
      description: "24-hour demand curve and autoscaling instance timeline",
      stageLabel: "Stage 5",
    },
    {
      id: "scenarios",
      label: "Saved Scenarios",
      href: "/scenarios",
      description: "Persisted Neon PostgreSQL runs and side-by-side comparison",
      stageLabel: "Stage 6–7",
    },
    {
      id: "how-we-decide",
      label: "How We Decide",
      href: "/how-we-decide",
      description: "Transparent scoring rules, formulas, and assumptions",
      stageLabel: "Stage 4 & 9",
    },
  ] satisfies NavItem[],

  serviceModels: [
    {
      id: "iaas",
      acronym: "IaaS",
      name: "Infrastructure as a Service",
      tagline: "Rent raw compute, storage, and networking",
      summary:
        "You manage the operating system, runtime, middleware, and application while the cloud provider operates the physical servers, virtualization, and data center.",
      managementSplit: "5 of 9 layers managed by you",
      managedByCustomer: ["Application", "Data", "Runtime", "Middleware", "OS"],
      managedByProvider: ["Virtualization", "Servers", "Storage", "Networking"],
      bestFor: "Custom OS configurations, lift-and-shift migrations, and fine-grained infra control.",
      costProfile: "Lower base unit price, higher operational effort and idle capacity risk.",
    },
    {
      id: "paas",
      acronym: "PaaS",
      name: "Platform as a Service",
      tagline: "Deploy code without managing servers",
      summary:
        "The provider handles servers, OS patching, runtimes, and scaling plumbing so teams focus directly on application code and data.",
      managementSplit: "2 of 9 layers managed by you",
      managedByCustomer: ["Application", "Data"],
      managedByProvider: [
        "Runtime",
        "Middleware",
        "OS",
        "Virtualization",
        "Servers",
        "Storage",
        "Networking",
      ],
      bestFor: "Web apps, REST APIs, student and startup projects needing fast iteration.",
      costProfile: "Moderate compute rate with lower DevOps overhead and faster delivery.",
    },
    {
      id: "saas",
      acronym: "SaaS",
      name: "Software as a Service",
      tagline: "Use complete applications on subscription",
      summary:
        "The entire stack—from infrastructure to software updates—is delivered over the browser as a ready-to-use service billed per user or usage tier.",
      managementSplit: "0 of 9 infra layers (provider managed)",
      managedByCustomer: ["User configuration & business data"],
      managedByProvider: [
        "Application",
        "Runtime",
        "Middleware",
        "OS",
        "Virtualization",
        "Servers",
        "Storage",
        "Networking",
      ],
      bestFor: "Standard workflows like email, CRM, collaboration, and analytics dashboards.",
      costProfile: "Predictable subscription cost with minimal maintenance, limited customization.",
    },
  ] satisfies ServiceModelInfo[],

  deploymentModels: [
    {
      id: "public",
      name: "Public",
      ownership: "Third-party cloud provider",
      summary:
        "Multi-tenant infrastructure shared logically across customers and accessed over the internet on a pay-as-you-go basis.",
      controlLevel: "Standard (shared responsibility)",
      costModel: "Zero CapEx · pure OpEx",
      idealFor: "Variable traffic, rapid launches, prototypes, and global web apps.",
    },
    {
      id: "private",
      name: "Private",
      ownership: "Single organization (dedicated)",
      summary:
        "Isolated cloud resources operated exclusively for one organization, either on-premises or in a dedicated hosted environment.",
      controlLevel: "Highest (full policy & isolation)",
      costModel: "High CapEx or dedicated lease",
      idealFor: "Strict regulatory workloads, sensitive data, and predictable heavy usage.",
    },
    {
      id: "hybrid",
      name: "Hybrid",
      ownership: "Combined private + public",
      summary:
        "Connects private infrastructure with public cloud services so sensitive data stays internal while peak workloads burst outward.",
      controlLevel: "Balanced (workload-tiered)",
      costModel: "Mixed fixed + elastic OpEx",
      idealFor: "Gradual cloud migration, compliance-bound apps with seasonal spikes.",
    },
    {
      id: "community",
      name: "Community",
      ownership: "Consortium of shared institutions",
      summary:
        "Infrastructure shared by organizations with common security, compliance, or mission needs such as universities or healthcare networks.",
      controlLevel: "Shared governance across members",
      costModel: "Split CapEx/OpEx across consortium",
      idealFor: "Research collaborations, government agencies, and regulated peer groups.",
    },
  ] satisfies DeploymentModelInfo[],

  roadmapPages: {
    advisor: {
      path: "/advisor",
      title: "Cost Advisor",
      subtitle:
        "Guided workload intake, transparent monthly cost estimation, and service/deployment recommendations.",
      stage: "Planned for Stages 2–4",
      commitCheckpoint: "feat: implement workload input and validation",
      plannedCapabilities: [
        "Structured workload inputs (compute, traffic, storage, compliance, ops capacity) with strict validation",
        "Monthly cost estimation engine using the official 720-hour billing month",
        "Rule-based recommendation explaining why IaaS, PaaS, or SaaS fits best",
        "Deployment model fit analysis across Public, Private, Hybrid, and Community options",
      ],
    },
    simulator: {
      path: "/simulator",
      title: "Elasticity Simulator",
      subtitle:
        "24-hour autoscaling simulator demonstrating instance provisioning lag and target utilisation behaviour.",
      stage: "Planned for Stage 5",
      commitCheckpoint: "feat: add 24-hour elasticity simulator",
      plannedCapabilities: [
        "Hourly workload profile simulation across a full 24-hour cycle",
        "Instance count sizing driven by the official 70% target utilisation threshold",
        "Minimum floor enforcement of 1 active instance at all times",
        "1-hour scale-up delay modelling to surface capacity lag and peak SLA risk",
      ],
    },
    scenarios: {
      path: "/scenarios",
      title: "Saved Scenarios",
      subtitle:
        "Persistent scenario history and side-by-side comparison backed by Neon PostgreSQL.",
      stage: "Planned for Stages 6–7",
      commitCheckpoint: "feat: persist scenarios with Neon PostgreSQL",
      plannedCapabilities: [
        "Real PostgreSQL persistence using Neon (no mock or fake database records)",
        "Load, inspect, and compare saved workload configurations side by side",
        "REST API endpoints for programmatic estimate computation and retrieval",
        "PDF summary report export in Stage 8",
      ],
    },
    howWeDecide: {
      path: "/how-we-decide",
      title: "How We Decide",
      subtitle:
        "Plain-language documentation of CloudWise formulas, weighting criteria, and course assumptions.",
      stage: "Planned for Stages 4 & 9",
      commitCheckpoint: "docs: add architecture diagram and project documentation",
      plannedCapabilities: [
        "Exact mathematical definitions for instance count, utilisation, and 720-hour monthly cost",
        "Decision-tree breakdown explaining every IaaS / PaaS / SaaS trade-off",
        "Deployment model selection criteria covering compliance, data sensitivity, and burstiness",
        "Full system architecture diagram and viva-ready explanations",
      ],
    },
  } satisfies Record<string, StageRoadmapItem>,
} as const;

export const OFFICIAL_PARAM_CARDS = [
  {
    id: "utilisation",
    label: "Target Utilisation",
    value: `${CLOUDWISE_CONFIG.parameters.targetUtilisationPercent}%`,
    detail: "Autoscaling threshold before adding capacity",
  },
  {
    id: "min-instances",
    label: "Minimum Instances",
    value: String(CLOUDWISE_CONFIG.parameters.minInstances),
    detail: "Baseline floor kept active during low demand",
  },
  {
    id: "scale-delay",
    label: "Scale-Up Delay",
    value: `${CLOUDWISE_CONFIG.parameters.scaleUpDelayHours} hr`,
    detail: "Provisioning lag between trigger and live node",
  },
  {
    id: "month-duration",
    label: "Month Duration",
    value: `${CLOUDWISE_CONFIG.parameters.monthDurationHours} hrs`,
    detail: "Standard 30-day billing horizon (30 × 24)",
  },
] as const;
