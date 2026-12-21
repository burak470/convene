import { Contacts, Field, RegistrationForm, contacts, read, type RegistrationProps } from "./RegistrationForm";

import type { SponsorAccount, SponsorRegistration } from "@/types/models";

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
  onCreateSponsor: (sponsor: SponsorRegistration) => Promise<SponsorAccount>;
}

export function CreateSponsor({ onCreateSponsor, ...props }: CreateSponsorProps) {
  async function save(data: FormData) {
    const sponsor = await onCreateSponsor({
      name: read(data, "name"), organization_type: read(data, "organization_type"),
      phone_number: contacts(data, "phone"),
      email: contacts(data, "email").map(email => email.toLowerCase()),
      password: String(data.get("password")),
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
