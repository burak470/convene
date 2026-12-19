import { Contacts, Field, RegistrationForm, contacts, read, type RegistrationProps } from "./RegistrationForm";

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


const demo = {
  name: "Databricks AI & Systems", organization_type: ORG_TYPE_OPTIONS[2],
  "email.0": "sponsorships@databricks.com", "email.1": "events-billing@databricks.com",
  "phone.0": "+1 (866) 386-4404", "phone.1": "+1 (415) 960-4031",
  password: "Lakehouse2026!", confirm: "Lakehouse2026!",
};

interface CreateSponsorProps extends RegistrationProps {
  onCreateSponsor: (sponsor: SponsorAccount) => Promise<SponsorAccount>;
}

export function CreateSponsor({ onCreateSponsor, ...props }: CreateSponsorProps) {
  async function save(data: FormData) {
    const sponsor = await onCreateSponsor({
      sponsor_id: "SPN-2026-" + Math.floor(100 + Math.random() * 900),
      name: read(data, "name"), organization_type: read(data, "organization_type"),
      logo: "", phone_number: contacts(data, "phone"),
      email: contacts(data, "email").map(email => email.toLowerCase()),
      password: String(data.get("password")), created_at: new Date().toISOString(),
    });
    return sponsor.name;
  }

  return (
    <RegistrationForm {...props} kind="sponsor" save={save} demo={demo}>
      <Field name="name" label="Organization name" autoComplete="organization" maxLength={200} />
      <Field name="organization_type" label="Organization type" options={ORG_TYPE_OPTIONS} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Contacts kind="email" />
        <Contacts kind="phone" />
      </div>
    </RegistrationForm>
  );
}
