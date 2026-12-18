import React, { useState } from "react";
import { USE_MOCK } from "@/api/client";
import { sponsorshipApi } from "@/api/sponsorshipApi";

export interface SponsorAccount {
  sponsor_id: string;
  name: string;
  organization_type: string;
  logo: string;
  phone_number: string[]; // multivalued: {phone_number}
  email: string[]; // multivalued: {email}
  password?: string;
  created_at: string;
}

export const initialMockSponsors: SponsorAccount[] = [
  {
    sponsor_id: "SPN-2026-001",
    name: "Acme Data Systems",
    organization_type: "Enterprise Technology & Infrastructure",
    logo: "🏢",
    phone_number: ["+1 (415) 555-0199", "+1 (800) 555-ACME"],
    email: ["partnerships@acmedata.com", "billing@acmedata.com"],
    password: "••••••••••••",
    created_at: "2026-01-10T10:00:00.000Z",
  },
  {
    sponsor_id: "SPN-2026-002",
    name: "Snowflake Computing",
    organization_type: "Cloud & Database Systems",
    logo: "❄️",
    phone_number: ["+1 (844) 766-9355"],
    email: ["events@snowflake.com", "sponsor-leads@snowflake.com"],
    password: "••••••••••••",
    created_at: "2026-01-14T12:30:00.000Z",
  },
  {
    sponsor_id: "SPN-2026-003",
    name: "Oracle Labs",
    organization_type: "High-Performance Computing & Research",
    logo: "🔬",
    phone_number: ["+1 (650) 506-7000"],
    email: ["research-sponsorships@oracle.com"],
    password: "••••••••••••",
    created_at: "2026-01-22T08:45:00.000Z",
  },
];

const ORG_TYPE_OPTIONS = [
  "Enterprise Technology & Infrastructure",
  "Cloud & Database Systems",
  "Artificial Intelligence & ML Systems",
  "High-Performance Computing & Hardware",
  "Venture Capital & Innovation Labs",
  "Academic & Research Foundation",
  "Government & Non-Profit Organization",
];

const PRESET_LOGOS = ["🏢", "⚡", "☁️", "🔬", "🛡️", "🌐", "💎", "🚀", "📊", "🧠"];

interface CreateSponsorProps {
  onBackToLogin: () => void;
  onCreateSponsor: (sponsor: SponsorAccount) => void;
  onLoginAsSponsor: (companyName: string) => void;
}

export const CreateSponsor: React.FC<CreateSponsorProps> = ({
  onBackToLogin,
  onCreateSponsor,
  onLoginAsSponsor,
}) => {
  const [name, setName] = useState("");
  const [organizationType, setOrganizationType] = useState(ORG_TYPE_OPTIONS[0]);
  const [logo, setLogo] = useState("🏢");
  const [customLogoUrl, setCustomLogoUrl] = useState("");
  const [useCustomUrl, setUseCustomUrl] = useState(false);

  // Multivalued phone numbers: {phone_number}
  const [phoneNumbers, setPhoneNumbers] = useState<string[]>([]);
  const [newPhoneInput, setNewPhoneInput] = useState("");

  // Multivalued emails: {email}
  const [emails, setEmails] = useState<string[]>([]);
  const [newEmailInput, setNewEmailInput] = useState("");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [validationError, setValidationError] = useState<string | null>(null);
  const [createdSponsor, setCreatedSponsor] = useState<SponsorAccount | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleAddPhone = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newPhoneInput.trim();
    if (!trimmed) return;
    if (phoneNumbers.includes(trimmed)) {
      setValidationError("Phone number already added.");
      return;
    }
    setPhoneNumbers([...phoneNumbers, trimmed]);
    setNewPhoneInput("");
    setValidationError(null);
  };

  const handleRemovePhone = (index: number) => {
    setPhoneNumbers(phoneNumbers.filter((_, idx) => idx !== index));
  };

  const handleAddEmail = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newEmailInput.trim().toLowerCase();
    if (!trimmed || !trimmed.includes("@")) {
      setValidationError("Please enter a valid email address.");
      return;
    }
    if (emails.includes(trimmed)) {
      setValidationError("Email already added.");
      return;
    }
    setEmails([...emails, trimmed]);
    setNewEmailInput("");
    setValidationError(null);
  };

  const handleRemoveEmail = (index: number) => {
    setEmails(emails.filter((_, idx) => idx !== index));
  };

  // Demo autofill for sponsors
  const handleFillDemo = () => {
    setName("Databricks AI & Systems");
    setOrganizationType("Artificial Intelligence & ML Systems");
    setLogo("⚡");
    setUseCustomUrl(false);
    setEmails(["sponsorships@databricks.com", "events-billing@databricks.com"]);
    setPhoneNumbers(["+1 (866) 386-4404", "+1 (415) 960-4031"]);
    setPassword("Lakehouse2026!");
    setConfirmPassword("Lakehouse2026!");
    setValidationError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!name.trim()) {
      setValidationError("Please enter the organization name.");
      return;
    }

    const finalEmails = [...emails];
    if (newEmailInput.trim() && newEmailInput.includes("@")) {
      if (!finalEmails.includes(newEmailInput.trim().toLowerCase())) {
        finalEmails.push(newEmailInput.trim().toLowerCase());
      }
    }
    if (finalEmails.length === 0) {
      setValidationError("Please add at least one contact email for your organization.");
      return;
    }

    const finalPhones = [...phoneNumbers];
    if (newPhoneInput.trim()) {
      if (!finalPhones.includes(newPhoneInput.trim())) {
        finalPhones.push(newPhoneInput.trim());
      }
    }
    if (finalPhones.length === 0) {
      setValidationError("Please add at least one contact phone number.");
      return;
    }

    if (!password) {
      setValidationError("Please set a password for the sponsor account.");
      return;
    }
    if (password.length < 6) {
      setValidationError("Password must be at least 6 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setValidationError("Passwords do not match.");
      return;
    }

    const activeLogo = useCustomUrl && customLogoUrl.trim() ? customLogoUrl.trim() : logo;

    if (USE_MOCK) {
      const newSponsor: SponsorAccount = {
        sponsor_id: `SPN-2026-${Math.floor(100 + Math.random() * 900)}`,
        name: name.trim(),
        organization_type: organizationType,
        logo: activeLogo,
        phone_number: finalPhones,
        email: finalEmails,
        password: password,
        created_at: new Date().toISOString(),
      };

      onCreateSponsor(newSponsor);
      setCreatedSponsor(newSponsor);
      return;
    }

    setSubmitting(true);
    try {
      const res = await sponsorshipApi.registerSponsor({
        name: name.trim(),
        organizationType,
        logo: activeLogo,
        emails: finalEmails,
        phoneNumbers: finalPhones,
        password,
      });

      const createdAccount: SponsorAccount = {
        sponsor_id: `SPN-${res.sponsor.sponsorId}`,
        name: res.sponsor.name,
        organization_type: res.sponsor.organizationType || organizationType,
        logo: res.sponsor.logo || activeLogo,
        phone_number: res.sponsor.phoneNumbers,
        email: res.sponsor.emails,
        created_at: new Date().toISOString(),
      };
      setCreatedSponsor(createdAccount);
    } catch (err) {
      setValidationError(err instanceof Error ? err.message : "Failed to register sponsor.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex-1 flex flex-col justify-center py-2 max-w-2xl mx-auto w-full">
      {/* Top back navigation */}
      <div className="flex items-center justify-between mb-6 pb-3 border-b border-white/10">
        <button
          type="button"
          onClick={onBackToLogin}
          className="flex items-center gap-1.5 text-xs text-[#86868b] hover:text-[#f2e7d5] transition cursor-pointer"
        >
          ← Back to Sponsor Login
        </button>
        <button
          type="button"
          onClick={handleFillDemo}
          className="text-xs text-[#fcd386] hover:underline cursor-pointer"
        >
          Fill Demo Data
        </button>
      </div>

      {createdSponsor ? (
        /* SUCCESS STATE */
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.04] p-6 sm:p-8 space-y-6 animate-fadeIn">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/[0.06] border border-white/10 flex items-center justify-center text-3xl shrink-0 shadow-md">
              {createdSponsor.logo.startsWith("http") ? (
                <img
                  src={createdSponsor.logo}
                  alt={createdSponsor.name}
                  className="w-10 h-10 object-contain rounded"
                />
              ) : (
                <span>{createdSponsor.logo}</span>
              )}
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {createdSponsor.sponsor_id}
                </span>
                <span className="px-2 py-0.5 rounded text-[11px] bg-[#fcd386]/20 text-[#fcd386] border border-[#fcd386]/30">
                  {createdSponsor.organization_type}
                </span>
              </div>
              <h2 className="text-2xl font-semibold text-[#f2e7d5]">
                {createdSponsor.name} Registered!
              </h2>
              <p className="text-sm text-[#86868b]">
                Your corporate sponsorship profile has been created and is ready to apply for packages.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#1e1e1f] p-5 space-y-3 text-xs">
            <div className="flex justify-between border-b border-white/5 pb-2">
              <span className="text-[#86868b]">Organization Name</span>
              <span className="text-[#f2e7d5] font-medium">{createdSponsor.name}</span>
            </div>
            <div className="flex justify-between border-b border-white/5 pb-2">
              <span className="text-[#86868b]">Organization Type</span>
              <span className="text-[#f2e7d5]">{createdSponsor.organization_type}</span>
            </div>
            <div className="flex justify-between border-b border-white/5 pb-2">
              <span className="text-[#86868b]">Contact Emails ({createdSponsor.email.length})</span>
              <span className="text-[#fcd386] font-mono">{createdSponsor.email.join(", ")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#86868b]">Phone Numbers ({createdSponsor.phone_number.length})</span>
              <span className="text-[#f2e7d5] font-mono">{createdSponsor.phone_number.join(", ")}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onLoginAsSponsor(createdSponsor.name)}
              className="flex-1 min-w-[200px] px-5 py-3.5 rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold text-sm hover:opacity-90 transition cursor-pointer shadow-lg text-center"
            >
              Enter Sponsor Portal as {createdSponsor.name} →
            </button>
            <button
              type="button"
              onClick={onBackToLogin}
              className="px-4 py-3.5 rounded-xl border border-white/10 text-xs text-[#86868b] hover:text-[#f2e7d5] transition cursor-pointer"
            >
              Return to Sponsor Login
            </button>
          </div>
        </div>
      ) : (
        /* SPONSOR REGISTRATION FORM */
        <div className="space-y-6">
          <div>
            <div className="inline-block px-2.5 py-0.5 rounded-full bg-[#fcd386]/15 border border-[#fcd386]/30 text-[#fcd386] text-[11px] font-semibold uppercase tracking-wider mb-2">
              Corporate Sponsor Registration
            </div>
            <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#f2e7d5] mb-1.5">
              Register Sponsor Organization
            </h1>
            <p className="text-xs leading-relaxed text-[#86868b]">
              Create an organization account to browse conference sponsorship packages, fund awards, and allocate exhibition booths.
            </p>
          </div>

          {validationError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center justify-between">
              <span>⚠️ {validationError}</span>
              <button
                type="button"
                onClick={() => setValidationError(null)}
                className="text-rose-400 hover:text-white ml-2"
              >
                ✕
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* 1. Organization Details (name, organization_type, logo) */}
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:p-5 space-y-4">
              <span className="block text-xs font-semibold text-[#f2e7d5] uppercase tracking-wider">
                1. Organization Profile
              </span>

              {/* Name */}
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#86868b] mb-1.5">
                  Organization / Company Name (name)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Acme Data Systems, Snowflake, Google Cloud"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-sm outline-none focus:border-[#fcd386]"
                />
              </div>

              {/* Organization Type */}
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#86868b] mb-1.5">
                  Organization Type (organization_type)
                </label>
                <select
                  value={organizationType}
                  onChange={(e) => setOrganizationType(e.target.value)}
                  className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3 py-2.5 text-xs outline-none focus:border-[#fcd386]"
                >
                  {ORG_TYPE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt} className="bg-[#1e1e1f] text-white">
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {/* Logo Selection */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] uppercase tracking-wider text-[#86868b]">
                    Organization Logo (logo)
                  </label>
                  <button
                    type="button"
                    onClick={() => setUseCustomUrl(!useCustomUrl)}
                    className="text-[10px] text-[#fcd386] hover:underline cursor-pointer"
                  >
                    {useCustomUrl ? "Choose Icon Preset" : "Enter Image URL"}
                  </button>
                </div>

                {useCustomUrl ? (
                  <input
                    type="url"
                    placeholder="https://example.com/logo.png"
                    value={customLogoUrl}
                    onChange={(e) => setCustomLogoUrl(e.target.value)}
                    className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-sm outline-none focus:border-[#fcd386]"
                  />
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    {PRESET_LOGOS.map((icon) => (
                      <button
                        key={icon}
                        type="button"
                        onClick={() => setLogo(icon)}
                        className={`w-10 h-10 rounded-xl border text-xl flex items-center justify-center transition cursor-pointer ${
                          logo === icon
                            ? "bg-[#fcd386]/20 border-[#fcd386] shadow-sm scale-105"
                            : "border-white/10 bg-white/[0.03] hover:bg-white/10"
                        }`}
                      >
                        {icon}
                      </button>
                    ))}
                    <div className="ml-2 flex items-center gap-2 text-xs text-[#86868b]">
                      <span>Selected Logo:</span>
                      <span className="text-2xl">{logo}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 2. Multivalued Emails: {email} */}
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="block text-xs font-semibold text-[#f2e7d5] uppercase tracking-wider">
                  2. Contact Emails {"{email}"}
                </span>
                <span className="text-[11px] text-[#86868b]">
                  {emails.length} email{emails.length === 1 ? "" : "s"} registered
                </span>
              </div>
              <p className="text-[11px] text-[#86868b]">
                Add one or multiple corporate emails (e.g. partnerships liaison, billing, booth logistics).
              </p>

              {emails.length > 0 && (
                <div className="space-y-1.5">
                  {emails.map((em, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-2 rounded-lg border border-white/5 bg-black/20 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-[#fcd386]">✉️</span>
                        <span className="font-mono text-[#f2e7d5]">{em}</span>
                        {index === 0 && (
                          <span className="text-[9px] uppercase px-1.5 py-0.2 rounded bg-white/10 text-[#86868b]">
                            Primary
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveEmail(index)}
                        className="text-xs text-[#86868b] hover:text-rose-400 px-2 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2">
                <input
                  type="email"
                  placeholder="partnerships@company.com"
                  value={newEmailInput}
                  onChange={(e) => setNewEmailInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddEmail();
                    }
                  }}
                  className="flex-1 rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2 text-xs outline-none focus:border-[#fcd386]"
                />
                <button
                  type="button"
                  onClick={() => handleAddEmail()}
                  className="px-4 py-2 rounded-xl bg-white/10 text-xs text-[#f2e7d5] hover:bg-white/20 transition cursor-pointer font-medium shrink-0"
                >
                  + Add Email
                </button>
              </div>
            </div>

            {/* 3. Multivalued Phone Numbers: {phone_number} */}
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="block text-xs font-semibold text-[#f2e7d5] uppercase tracking-wider">
                  3. Phone Numbers {"{phone_number}"}
                </span>
                <span className="text-[11px] text-[#86868b]">
                  {phoneNumbers.length} number{phoneNumbers.length === 1 ? "" : "s"} registered
                </span>
              </div>
              <p className="text-[11px] text-[#86868b]">
                Add one or multiple corporate contact numbers (e.g. headquarters line, representative mobile).
              </p>

              {phoneNumbers.length > 0 && (
                <div className="space-y-1.5">
                  {phoneNumbers.map((ph, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-2 rounded-lg border border-white/5 bg-black/20 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-[#fcd386]">📞</span>
                        <span className="font-mono text-[#f2e7d5]">{ph}</span>
                        {index === 0 && (
                          <span className="text-[9px] uppercase px-1.5 py-0.2 rounded bg-white/10 text-[#86868b]">
                            Primary
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemovePhone(index)}
                        className="text-xs text-[#86868b] hover:text-rose-400 px-2 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2">
                <input
                  type="tel"
                  placeholder="+1 (800) 555-0199 or +90 (212) 555-0100"
                  value={newPhoneInput}
                  onChange={(e) => setNewPhoneInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddPhone();
                    }
                  }}
                  className="flex-1 rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2 text-xs outline-none focus:border-[#fcd386]"
                />
                <button
                  type="button"
                  onClick={() => handleAddPhone()}
                  className="px-4 py-2 rounded-xl bg-white/10 text-xs text-[#f2e7d5] hover:bg-white/20 transition cursor-pointer font-medium shrink-0"
                >
                  + Add Phone
                </button>
              </div>
            </div>

            {/* 4. Portal Password */}
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:p-5 space-y-4">
              <span className="block text-xs font-semibold text-[#f2e7d5] uppercase tracking-wider">
                4. Portal Credentials
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[11px] uppercase tracking-wider text-[#86868b]">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-[10px] text-[#86868b] hover:text-[#f2e7d5] cursor-pointer"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Min. 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-sm outline-none focus:border-[#fcd386]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#86868b] mb-1.5">
                    Confirm Password
                  </label>
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Re-enter password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-sm outline-none focus:border-[#fcd386]"
                  />
                </div>
              </div>
            </div>

            {/* Submit */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-4 px-6 rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold text-sm hover:opacity-90 transition cursor-pointer shadow-lg text-center disabled:opacity-50"
              >
                {submitting ? "Registering Organization..." : "Register Organization as Sponsor"}
              </button>
            </div>

            <div className="text-center pt-2 text-xs text-[#86868b]">
              Already registered as a sponsor?{" "}
              <button
                type="button"
                onClick={onBackToLogin}
                className="text-[#fcd386] hover:underline cursor-pointer font-medium"
              >
                Sign in to Sponsor Portal
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
