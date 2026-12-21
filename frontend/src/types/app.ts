export type LoginMode =
  | "academic"
  | "sponsor"
  | "admin"
  | "register"
  | "sponsor-register"
  | "forgot-password";

export type Role = "Chair" | "Reviewer" | "Author" | "Admin";
export type Screen = {
  id: string;
  label: string;
  role: Role;
  path: string;
};

export const roleScreens: Record<Role, Screen[]> = {
  Chair: [
    { id: "dash", label: "Dashboard", role: "Chair", path: "/chair/dashboard" },
    {
      id: "conf-overview",
      label: "Conference overview",
      role: "Chair",
      path: "/chair/overview",
    },
    {
      id: "assign",
      label: "Paper assignment",
      role: "Chair",
      path: "/chair/assign",
    },
    {
      id: "decide",
      label: "Acceptance decisions",
      role: "Chair",
      path: "/chair/decisions",
    },
    {
      id: "schedule",
      label: "Session schedule",
      role: "Chair",
      path: "/chair/schedule",
    },
    {
      id: "sponsorships",
      label: "Sponsorships",
      role: "Chair",
      path: "/chair/sponsorships",
    },
    { id: "awards", label: "Awards", role: "Chair", path: "/chair/awards" },
    {
      id: "create",
      label: "Create conference",
      role: "Chair",
      path: "/chair/create",
    },
  ],
  Reviewer: [
    {
      id: "dash",
      label: "Dashboard",
      role: "Reviewer",
      path: "/reviewer/dashboard",
    },
    {
      id: "bid",
      label: "Paper bidding & COI",
      role: "Reviewer",
      path: "/reviewer/bidding",
    },
    {
      id: "review",
      label: "Submit review",
      role: "Reviewer",
      path: "/reviewer/reviews",
    },
  ],
  Author: [
    {
      id: "dash",
      label: "My manuscripts",
      role: "Author",
      path: "/author/dashboard",
    },
    {
      id: "browse",
      label: "Browse conferences",
      role: "Author",
      path: "/author/conferences",
    },
  ],
  Admin: [
    {
      id: "users",
      label: "User management",
      role: "Admin",
      path: "/admin/users",
    },
    {
      id: "research",
      label: "Research areas",
      role: "Admin",
      path: "/admin/research-areas",
    },
    {
      id: "approvals",
      label: "Conferences",
      role: "Admin",
      path: "/admin/approvals",
    },
    {
      id: "reports",
      label: "Statistical reports",
      role: "Admin",
      path: "/admin/reports",
    },
    {
      id: "chairPapers",
      label: "Chair-authored papers",
      role: "Admin",
      path: "/admin/chair-papers",
    },
  ],
};

export const allScreens: Screen[] = [
  ...roleScreens.Chair,
  ...roleScreens.Reviewer,
  ...roleScreens.Author,
  ...roleScreens.Admin,
];

export const getDefaultRouteForRole = (role: Role): string =>
  role === "Admin" ? "/admin/users" : roleScreens[role][0].path;

export const getScreenPath = (role: Role, screenId: string): string => {
  if (screenId === "submit") return "/author/submit";
  if (screenId === "coi") return "/reviewer/bidding";
  const match =
    roleScreens[role]?.find((s) => s.id === screenId) ||
    allScreens.find((s) => s.id === screenId);
  return match ? match.path : getDefaultRouteForRole(role);
};

export interface ConfSponsorshipPackage {
  id: string;
  conference?: string;
  tier: string;
  minAmount: number;
  benefits: string;
  spots: number;
  confirmed: number;
  hasAwardNamingRight: boolean;
  boothSpec?: string;
  passes?: string;
  awardNaming?: string;
  branding?: string;
  speaking?: string;
  talent?: string;
}

export interface ConfSponsorshipApplication {
  id: number;
  company: string;
  conference?: string;
  tier: string;
  amountPaid: number;
  contact: string;
  status: "Approved" | "Pending" | "Rejected" | "Below Minimum";
  date: string;
  notes: string;
  preferredTracks: string[];
  hasAwardNamingRight: boolean;
  awardNamingCitation?: string;
  assignedTrack?: string;
}
