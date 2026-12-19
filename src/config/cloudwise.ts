/**
 * Official course-wide configuration for Problem 2 — CloudWise.
 * Single source of truth. Identical for all students — do not derive
 * personal parameter variants from the roll number.
 */
export const CLOUDWISE_CONFIG = {
  rollNo: "2500320100547",
  problem: 2,
  targetUtilisation: 0.70,
  minimumInstances: 1,
  scaleUpDelayHours: 1,
  monthHours: 720,
} as const;

export const DAYS_PER_MONTH = CLOUDWISE_CONFIG.monthHours / 24;

/**
 * Official CloudWise / ABES rate card (INR).
 * Identical for all students — do not create personal variants.
 */
export const RATE_CARD = {
  iaasTiers: [
    {
      id: "iaas-small",
      label: "IaaS Small",
      hourlyPriceInr: 4,
      capacityRps: 100,
    },
    {
      id: "iaas-medium",
      label: "IaaS Medium",
      hourlyPriceInr: 8,
      capacityRps: 200,
    },
    {
      id: "iaas-large",
      label: "IaaS Large",
      hourlyPriceInr: 16,
      capacityRps: 400,
    },
  ],
  reservedIaaSDiscount: 0.4,
  paas: {
    label: "PaaS",
    hourlyPriceInr: 6,
    capacityRps: 150,
  },
  saas: {
    label: "SaaS",
    monthlyPricePerUserInr: 150,
    capacityRps: null,
  },
  onPremise: {
    label: "On-premise",
    hardwareCapexInr: 240_000,
    amortizationMonths: 36,
    monthlyMaintenanceInr: 3_000,
    capacityRps: 400,
  },
  storagePerGbMonthInr: 2,
  dataTransferOutPerGbInr: 5,
} as const;

export const PROJECT_INFO = {
  name: "CloudWise",
  title: "Intelligent Cloud Service Model & Cost Advisor",
  shortDescription:
    "Compare cloud service models, estimate monthly costs and understand elastic scaling.",
  student: "Harshit Sharma",
  rollNumber: CLOUDWISE_CONFIG.rollNo,
  problemNumber: CLOUDWISE_CONFIG.problem,
  problemStatement: `Problem ${CLOUDWISE_CONFIG.problem} — CloudWise`,
  subject: "Fundamental Cloud Computing (25VA302)",
  subjectCode: "25VA302",
  stage: "Problem 2 — Complete Advisor",
  repositoryUrl: "https://github.com/Harshit-638/CloudWise",
} as const;

export interface NavItem {
  id: "dashboard" | "advisor" | "simulator" | "scenarios" | "how-we-decide";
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

export const NAV_ITEMS: readonly NavItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    href: "/",
    description: "Project overview, cloud models, and official parameters",
  },
  {
    id: "advisor",
    label: "Cost Advisor",
    href: "/advisor",
    description: "Workload input, cost comparison, and model recommendation",
  },
  {
    id: "simulator",
    label: "Elasticity Simulator",
    href: "/simulator",
    description: "24-hour demand curve and autoscaling instance timeline",
  },
  {
    id: "scenarios",
    label: "Saved Scenarios",
    href: "/scenarios",
    description: "Persisted Neon PostgreSQL runs and side-by-side comparison",
  },
  {
    id: "how-we-decide",
    label: "How We Decide",
    href: "/how-we-decide",
    description: "Transparent scoring rules, formulas, and assumptions",
  },
];

export const SERVICE_MODELS: readonly ServiceModelInfo[] = [
  {
    id: "iaas",
    acronym: "IaaS",
    name: "Infrastructure as a Service",
    tagline: "Rent virtual compute, storage, and networking",
    summary:
      "You control the operating system, runtime, middleware, and application while the provider operates physical hardware, virtualization, and data center facilities.",
    managementSplit: "5 of 9 layers managed by you",
    managedByCustomer: ["Application", "Data", "Runtime", "Middleware", "OS"],
    managedByProvider: ["Virtualization", "Servers", "Storage", "Networking"],
    bestFor:
      "Custom OS setups, lift-and-shift migrations, and fine-grained infrastructure tuning.",
    costProfile:
      "Lower raw unit price, higher operational effort and idle-capacity risk.",
  },
  {
    id: "paas",
    acronym: "PaaS",
    name: "Platform as a Service",
    tagline: "Deploy applications without managing servers",
    summary:
      "The provider maintains servers, OS patching, runtimes, and scaling plumbing so developers focus directly on application code and data.",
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
    bestFor:
      "Web apps, REST APIs, and student or startup teams prioritizing delivery speed.",
    costProfile:
      "Moderate runtime cost with lower DevOps overhead and built-in platform scaling.",
  },
  {
    id: "saas",
    acronym: "SaaS",
    name: "Software as a Service",
    tagline: "Use managed software over the browser",
    summary:
      "The provider runs the entire stack—from physical servers to application updates—delivered as a ready-to-use subscription or usage-tiered service.",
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
    bestFor:
      "Standardized workflows like email, CRM, collaboration, and BI dashboards.",
    costProfile:
      "Predictable per-seat or tiered fee with minimal maintenance and limited customization.",
  },
];

export const DEPLOYMENT_MODELS: readonly DeploymentModelInfo[] = [
  {
    id: "public",
    name: "Public Cloud",
    ownership: "Third-party cloud provider",
    summary:
      "Multi-tenant infrastructure shared logically across customers and accessed over the internet on a pay-as-you-go basis.",
    controlLevel: "Standard (shared responsibility)",
    costModel: "Zero CapEx · pure OpEx",
    idealFor:
      "Variable traffic, fast launches, student prototypes, and global web apps.",
  },
  {
    id: "private",
    name: "Private Cloud",
    ownership: "Single organization (dedicated)",
    summary:
      "Isolated cloud infrastructure operated exclusively for one organization, either on-premises or in a dedicated hosted environment.",
    controlLevel: "Highest (full policy & isolation)",
    costModel: "High CapEx or dedicated lease",
    idealFor:
      "Strict regulatory workloads, sensitive data, and steady heavy utilization.",
  },
  {
    id: "hybrid",
    name: "Hybrid Cloud",
    ownership: "Combined private + public",
    summary:
      "Integrates private infrastructure with public cloud services so sensitive data remains internal while peak demand bursts outward.",
    controlLevel: "Balanced (workload-tiered)",
    costModel: "Mixed fixed + elastic OpEx",
    idealFor:
      "Phased cloud migrations and compliance-bound systems with seasonal spikes.",
  },
  {
    id: "community",
    name: "Community Cloud",
    ownership: "Consortium of peer institutions",
    summary:
      "Infrastructure shared by organizations with common security, compliance, or mission requirements such as universities or healthcare networks.",
    controlLevel: "Shared governance across members",
    costModel: "Split CapEx/OpEx across consortium",
    idealFor:
      "Research networks, public-sector agencies, and regulated peer collaborations.",
  },
];

export const OFFICIAL_PARAM_CARDS = [
  {
    id: "utilisation",
    label: "Target Utilisation",
    value: `${Math.round(CLOUDWISE_CONFIG.targetUtilisation * 100)}%`,
    detail: "Autoscaling threshold before adding capacity",
  },
  {
    id: "min-instances",
    label: "Minimum Instances",
    value: String(CLOUDWISE_CONFIG.minimumInstances),
    detail: "Baseline floor kept active during low demand",
  },
  {
    id: "scale-delay",
    label: "Scale-Up Delay",
    value: `${CLOUDWISE_CONFIG.scaleUpDelayHours} hr`,
    detail: "Provisioning lag between trigger and live node",
  },
  {
    id: "month-duration",
    label: "Month Duration",
    value: `${CLOUDWISE_CONFIG.monthHours} hrs`,
    detail: "Standard 30-day billing horizon (30 × 24)",
  },
] as const;

export const ROADMAP_PAGES = {
  advisor: {
    path: "/advisor",
    title: "Cost Advisor",
    subtitle:
      "Guided workload intake, transparent monthly cost estimation, and service/deployment recommendations.",
    stage: "Upcoming Feature",
    commitCheckpoint: "feat: implement workload input and validation",
    plannedCapabilities: [
      "Structured workload inputs (compute, traffic, storage, compliance, ops capacity) with strict validation",
      `Monthly cost estimation engine using the official ${CLOUDWISE_CONFIG.monthHours}-hour billing month`,
      "Rule-based recommendation explaining why IaaS, PaaS, or SaaS fits best",
      "Deployment model fit analysis across Public, Private, Hybrid, and Community Cloud",
    ],
  },
  simulator: {
    path: "/simulator",
    title: "Elasticity Simulator",
    subtitle:
      "24-hour autoscaling simulator demonstrating instance provisioning lag and target utilisation behaviour.",
    stage: "Upcoming Feature",
    commitCheckpoint: "feat: add 24-hour elasticity simulator",
    plannedCapabilities: [
      "Hourly workload profile simulation across a full 24-hour cycle",
      `Instance sizing driven by the official ${Math.round(CLOUDWISE_CONFIG.targetUtilisation * 100)}% target utilisation threshold`,
      `Minimum floor enforcement of ${CLOUDWISE_CONFIG.minimumInstances} active instance at all times`,
      `${CLOUDWISE_CONFIG.scaleUpDelayHours}-hour scale-up delay modelling to surface capacity lag and peak SLA risk`,
    ],
  },
  scenarios: {
    path: "/scenarios",
    title: "Saved Scenarios",
    subtitle:
      "Persistent scenario history and side-by-side comparison backed by Neon PostgreSQL.",
    stage: "Upcoming Feature",
    commitCheckpoint: "feat: persist scenarios with Neon PostgreSQL",
    plannedCapabilities: [
      "Real PostgreSQL persistence using Neon (zero mock or fake database records)",
      "Load, inspect, and compare saved workload configurations side by side",
      "REST API endpoints for programmatic estimate computation and retrieval",
      "PDF summary report export in a later milestone",
    ],
  },
  howWeDecide: {
    path: "/how-we-decide",
    title: "How We Decide",
    subtitle:
      "Plain-language documentation of CloudWise formulas, weighting criteria, and course assumptions.",
    stage: "Upcoming Feature",
    commitCheckpoint: "docs: add architecture diagram and project documentation",
    plannedCapabilities: [
      `Exact mathematical definitions for instance count, utilisation, and ${CLOUDWISE_CONFIG.monthHours}-hour monthly cost`,
      "Decision-tree breakdown explaining every IaaS / PaaS / SaaS trade-off",
      "Deployment model selection criteria covering compliance, data sensitivity, and burstiness",
      "System architecture diagram and viva-ready walkthrough notes",
    ],
  },
} satisfies Record<string, StageRoadmapItem>;
