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
  no: string;
  label: string;
  role: Role;
  path: string;
  fr: string;
};

export const roleScreens: Record<Role, Screen[]> = {
  Chair: [
    { id: "dash", no: "00", label: "Dashboard", role: "Chair", path: "/chair/dashboard", fr: "" },
    {
      id: "conf-overview",
      no: "01",
      label: "Conference Overview",
      role: "Chair",
      path: "/chair/overview",
      fr: "",
    },
    {
      id: "assign",
      no: "02",
      label: "Paper Assignment",
      role: "Chair",
      path: "/chair/assign",
      fr: "",
    },
    {
      id: "decide",
      no: "03",
      label: "Acceptance Decisions",
      role: "Chair",
      path: "/chair/decisions",
      fr: "",
    },
    {
      id: "schedule",
      no: "04",
      label: "Session Schedule",
      role: "Chair",
      path: "/chair/schedule",
      fr: "",
    },
    {
      id: "sponsorships",
      no: "05",
      label: "Sponsorships",
      role: "Chair",
      path: "/chair/sponsorships",
      fr: "",
    },
    { id: "awards", no: "06", label: "Awards", role: "Chair", path: "/chair/awards", fr: "" },
    {
      id: "create",
      no: "07",
      label: "Create Conference",
      role: "Chair",
      path: "/chair/create",
      fr: "",
    },
  ],
  Reviewer: [
    {
      id: "dash",
      no: "00",
      label: "Reviewer Dashboard",
      role: "Reviewer",
      path: "/reviewer/dashboard",
      fr: "",
    },
    {
      id: "bid",
      no: "01",
      label: "Paper Bidding & COI",
      role: "Reviewer",
      path: "/reviewer/bidding",
      fr: "",
    },
    {
      id: "review",
      no: "02",
      label: "Submit Review",
      role: "Reviewer",
      path: "/reviewer/reviews",
      fr: "",
    },
  ],
  Author: [
    {
      id: "dash",
      no: "00",
      label: "Author Dashboard",
      role: "Author",
      path: "/author/dashboard",
      fr: "",
    },
    {
      id: "browse",
      no: "01",
      label: "Browse Conferences",
      role: "Author",
      path: "/author/conferences",
      fr: "",
    },
  ],
  Admin: [
    {
      id: "users",
      no: "01",
      label: "User Management",
      role: "Admin",
      path: "/admin/users",
      fr: "",
    },
    {
      id: "research",
      no: "02",
      label: "Research Areas",
      role: "Admin",
      path: "/admin/research-areas",
      fr: "",
    },
    {
      id: "approvals",
      no: "03",
      label: "Conference Approvals",
      role: "Admin",
      path: "/admin/approvals",
      fr: "",
    },
    {
      id: "reports",
      no: "04",
      label: "Statistical Reports",
      role: "Admin",
      path: "/admin/reports",
      fr: "",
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
