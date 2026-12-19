import { Contacts, Field, RegistrationForm, contacts, read, type RegistrationProps } from "./RegistrationForm";

import type { Registration, UserAccount } from "@/types/models";
export type { UserAccount } from "@/types/models";

export const initialMockUsers: UserAccount[] = [
  {
    user_id: 1042,
    roles: ["Author", "Chair", "Reviewer"],
    name: {
      first_name: "Michael",
      last_name: "Stonebraker",
    },
    email: "michael.stonebraker@mit.edu",
    is_admin: false,
    phone_numbers: ["+1 (617) 253-1000", "+1 (617) 253-5851"],
    affiliation: "MIT CSAIL",
    title: "Prof.",
    created_at: "2026-01-15T09:30:00.000Z",
    address: {
      country: "United States",
      city: "Cambridge",
      zip_code: "02139",
    },
  },
  {
    user_id: 1043,
    roles: ["Author", "Admin"],
    name: {
      first_name: "Jennifer",
      last_name: "Widom",
    },
    email: "widom@stanford.edu",
    is_admin: true,
    phone_numbers: ["+1 (650) 723-2300"],
    affiliation: "Stanford University",
    title: "Prof.",
    created_at: "2026-01-18T14:15:00.000Z",
    address: {
      country: "United States",
      city: "Stanford",
      zip_code: "94305",
    },
  },
  {
    user_id: 1044,
    roles: ["Author", "Chair", "Reviewer"],
    name: {
      first_name: "Özgür",
      last_name: "Ulusoy",
    },
    email: "oulusoy@cs.bilkent.edu.tr",
    is_admin: false,
    phone_numbers: ["+90 (312) 290-1212", "+90 (312) 290-1213"],
    affiliation: "Bilkent University",
    title: "Prof.",
    created_at: "2026-02-01T11:00:00.000Z",
    address: {
      country: "Turkey",
      city: "Ankara",
      zip_code: "06800",
    },
  },
];

const TITLE_OPTIONS = [
  "Prof.",
  "Dr.",
  "Assoc. Prof.",
  "Assist. Prof.",
  "Postdoc Researcher",
  "PhD Candidate",
  "Mr.",
  "Ms.",
  "Mx.",
];

const demo = {
  "name.first_name": "Ada", "name.last_name": "Lovelace", email: "ada.lovelace@oxford.ac.uk",
  "phone.0": "+44 1865 270000", "phone.1": "+44 7700 900142", affiliation: "University of Oxford",
  "address.country": "United Kingdom", "address.city": "Oxford", "address.zip_code": "OX1 2JD",
  password: "AnalyticalEngine1843!", confirm: "AnalyticalEngine1843!",
};

interface CreateAccountProps extends RegistrationProps {
  onCreateAccount: (user: Registration) => Promise<UserAccount>;
}

export function CreateAccount({ onCreateAccount, ...props }: CreateAccountProps) {
  async function save(data: FormData) {
    const user = await onCreateAccount({
      name: { first_name: read(data, "name.first_name"), last_name: read(data, "name.last_name") },
      email: read(data, "email").toLowerCase(), password: String(data.get("password")),
      phone_numbers: contacts(data, "phone"), title: read(data, "title"), affiliation: read(data, "affiliation"),
      address: {
        country: read(data, "address.country"), city: read(data, "address.city"),
        zip_code: read(data, "address.zip_code") || "N/A",
      },
    });
    return user.email;
  }

  return (
    <RegistrationForm {...props} kind="academic" demo={demo} save={save}>
      <div className="grid gap-4 sm:grid-cols-[1fr_1.5fr_1.5fr]">
        <Field name="title" label="Title" defaultValue="Dr." options={TITLE_OPTIONS} />
        <Field name="name.first_name" label="First name" autoComplete="given-name" maxLength={80} />
        <Field name="name.last_name" label="Last name" autoComplete="family-name" maxLength={80} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="email" type="email" label="Email" autoComplete="email" maxLength={254} />
        <Contacts kind="phone" />
      </div>
      <Field name="affiliation" label="Affiliation" placeholder="University or organization" autoComplete="organization" maxLength={200} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field name="address.country" label="Country" autoComplete="country-name" maxLength={100} defaultValue="United States" />
        <Field name="address.city" label="City" autoComplete="address-level2" maxLength={100} />
        <Field name="address.zip_code" label="ZIP code (optional)" autoComplete="postal-code" maxLength={20} required={false} />
      </div>
    </RegistrationForm>
  );
}
