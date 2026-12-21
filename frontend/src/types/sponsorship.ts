export interface BenefitDto {
    benefitId: number;
    name: string;
    description: string | null;
    category: string | null;
}

export interface PackageCatalogDto {
    packageId: number;
    packageType: string;
    description: string | null;
    packageCost: number;
    conferenceId: number;
    conferenceName: string;
    startDate: string;
    endDate: string;
    hasNamingRights: boolean;
    benefits: string | null;
    approvedSponsors: number;
    spotsRemaining: number | null;
}

export interface CreatePackageRequest {
    conferenceId: number;
    packageType: string;
    packageCost: number;
    description?: string;
    hasNamingRights: boolean;
    benefitIds?: number[];
}

export interface TrackOptionDto {
    trackId: number;
    name: string;
    namingTaken: boolean;
}

export interface SponsorshipOverviewDto {
    sponsorshipId: number;
    sponsorId: number;
    sponsorName: string;
    status: "Pending" | "Approved" | "Rejected";
    contractDate: string;
    offeredAmount: number;
    contactName: string | null;
    contactEmail: string | null;
    notes: string | null;
    packageId: number;
    packageType: string;
    packageCost: number;
    hasNamingRights: boolean;
    conferenceId: number;
    conferenceName: string;
    assignedTrackId: number | null;
    assignedTrackName: string | null;
    awardTitle: string | null;
    preferredTracks: string[];
}

export interface CreateSponsorshipRequest {
    packageId: number;
    offeredAmount: number;
    contactName?: string;
    contactEmail?: string;
    notes?: string;
    preferredTrackIds: number[];
}

export interface SponsorshipDecisionRequestDto {
    status: "Approved" | "Rejected";
    assignedTrackId?: number;
}

export interface SponsorPortfolioSummaryDto {
    totalPledged: number;
    approvedPackages: number;
    pendingDecisions: number;
    confirmedBooths: number;
}

export interface SponsorPortfolioResponse {
    summary: SponsorPortfolioSummaryDto;
    applications: SponsorshipOverviewDto[];
}

export interface RegisterSponsorRequest {
    name: string;
    organizationType?: string;
    logo?: string;
    emails: string[];
    phoneNumbers: string[];
    password: string;
}

export interface SponsorLoginRequest {
    email: string;
    password: string;
}

export interface SponsorProfileDto {
    sponsorId: number;
    status: string;
    name: string;
    organizationType: string | null;
    logo: string | null;
    emails: string[];
    phoneNumbers: string[];
}

export interface SponsorAuthResponse {
    accountType: "sponsor";
    sponsor: SponsorProfileDto;
}