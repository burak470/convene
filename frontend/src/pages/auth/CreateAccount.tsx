import React, { useState } from "react";

export interface UserAccount {
  user_id: string; // Primary Key
  name: {
    first_name: string;
    last_name: string;
  };
  email: string;
  password: string;
  is_admin: boolean;
  phone_numbers: string[]; // Multivalued attribute: {phone_numbers}
  affiliation: string;
  title: string;
  created_at: string;
  adress: {
    country: string;
    city: string;
    zip_code: string;
  };
}

export const initialMockUsers: UserAccount[] = [
  {
    user_id: "USR-2026-1042",
    name: {
      first_name: "Michael",
      last_name: "Stonebraker",
    },
    email: "michael.stonebraker@mit.edu",
    password: "••••••••••••",
    is_admin: false,
    phone_numbers: ["+1 (617) 253-1000", "+1 (617) 253-5851"],
    affiliation: "MIT CSAIL",
    title: "Prof.",
    created_at: "2026-01-15T09:30:00.000Z",
    adress: {
      country: "United States",
      city: "Cambridge",
      zip_code: "02139",
    },
  },
  {
    user_id: "USR-2026-1043",
    name: {
      first_name: "Jennifer",
      last_name: "Widom",
    },
    email: "widom@stanford.edu",
    password: "••••••••••••",
    is_admin: true,
    phone_numbers: ["+1 (650) 723-2300"],
    affiliation: "Stanford University",
    title: "Prof.",
    created_at: "2026-01-18T14:15:00.000Z",
    adress: {
      country: "United States",
      city: "Stanford",
      zip_code: "94305",
    },
  },
  {
    user_id: "USR-2026-1044",
    name: {
      first_name: "Özgür",
      last_name: "Ulusoy",
    },
    email: "oulusoy@cs.bilkent.edu.tr",
    password: "••••••••••••",
    is_admin: false,
    phone_numbers: ["+90 (312) 290-1212", "+90 (312) 290-1213"],
    affiliation: "Bilkent University",
    title: "Prof.",
    created_at: "2026-02-01T11:00:00.000Z",
    adress: {
      country: "Turkey",
      city: "Ankara",
      zip_code: "06800",
    },
  },
];

interface CreateAccountProps {
  onBackToLogin: () => void;
  onCreateAccount: (user: UserAccount) => void;
  onLoginWithAccount: (user: UserAccount) => void;
}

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

export const CreateAccount: React.FC<CreateAccountProps> = ({
  onBackToLogin,
  onCreateAccount,
  onLoginWithAccount,
}) => {
  // Form fields compatible with the database schema
  const [title, setTitle] = useState("Dr.");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phoneNumbers, setPhoneNumbers] = useState<string[]>([]);
  const [newPhoneInput, setNewPhoneInput] = useState("");
  const [affiliation, setAffiliation] = useState("");
  const [country, setCountry] = useState("United States");
  const [city, setCity] = useState("");
  const [zipCode, setZipCode] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [createdUser, setCreatedUser] = useState<UserAccount | null>(null);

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

  const handleRemovePhone = (indexToRemove: number) => {
    setPhoneNumbers(phoneNumbers.filter((_, idx) => idx !== indexToRemove));
  };

  // 1-Click demo autofill for testing
  const handleFillDemo = () => {
    setTitle("Dr.");
    setFirstName("Ada");
    setLastName("Lovelace");
    setEmail("ada.lovelace@oxford.ac.uk");
    setPassword("AnalyticalEngine1843!");
    setConfirmPassword("AnalyticalEngine1843!");
    setPhoneNumbers(["+44 1865 270000", "+44 7700 900142"]);
    setAffiliation("University of Oxford");
    setCountry("United Kingdom");
    setCity("Oxford");
    setZipCode("OX1 2JD");
    setValidationError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!firstName.trim()) {
      setValidationError("Please enter your first name.");
      return;
    }
    if (!lastName.trim()) {
      setValidationError("Please enter your last name.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setValidationError("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setValidationError("Please enter a password.");
      return;
    }
    if (password.length < 6) {
      setValidationError("Password must be at least 6 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setValidationError("Passwords do not match. Please re-enter.");
      return;
    }
    if (phoneNumbers.length === 0 && !newPhoneInput.trim()) {
      setValidationError("Please provide at least one contact phone number.");
      return;
    }
    if (!affiliation.trim()) {
      setValidationError("Please specify your affiliation (e.g. university, company, lab).");
      return;
    }
    if (!country.trim() || !city.trim()) {
      setValidationError("Please enter your country and city.");
      return;
    }

    const finalPhoneNumbers = [...phoneNumbers];
    if (newPhoneInput.trim() && !finalPhoneNumbers.includes(newPhoneInput.trim())) {
      finalPhoneNumbers.push(newPhoneInput.trim());
    }

    const newUser: UserAccount = {
      user_id: `USR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      name: {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
      },
      email: email.trim().toLowerCase(),
      password: password,
      is_admin: false,
      phone_numbers: finalPhoneNumbers,
      affiliation: affiliation.trim(),
      title: title,
      created_at: new Date().toISOString(),
      adress: {
        country: country.trim(),
        city: city.trim(),
        zip_code: zipCode.trim() || "N/A",
      },
    };

    onCreateAccount(newUser);
    setCreatedUser(newUser);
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
          ← Back to Sign In
        </button>
        <button
          type="button"
          onClick={handleFillDemo}
          className="text-xs text-[#fcd386] hover:underline cursor-pointer"
        >
          Fill Demo Data
        </button>
      </div>

      {createdUser ? (
        /* SUCCESS CREATED STATE */
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.04] p-6 sm:p-8 space-y-6 animate-fadeIn">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center text-2xl font-bold shrink-0">
              ✓
            </div>
            <div className="space-y-1">
              <h2 className="text-2xl font-semibold text-[#f2e7d5]">
                Account Created Successfully!
              </h2>
              <p className="text-sm text-[#86868b]">
                Welcome, {createdUser.title} {createdUser.name.first_name} {createdUser.name.last_name}.
                Your account is ready.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#1e1e1f] p-5 space-y-3 text-xs">
            <div className="flex justify-between border-b border-white/5 pb-2">
              <span className="text-[#86868b]">Account Identifier</span>
              <span className="font-mono text-[#fcd386]">{createdUser.user_id}</span>
            </div>
            <div className="flex justify-between border-b border-white/5 pb-2">
              <span className="text-[#86868b]">Email Address</span>
              <span className="text-[#f2e7d5]">{createdUser.email}</span>
            </div>
            <div className="flex justify-between border-b border-white/5 pb-2">
              <span className="text-[#86868b]">Affiliation</span>
              <span className="text-[#f2e7d5]">{createdUser.affiliation}</span>
            </div>
            <div className="flex justify-between border-b border-white/5 pb-2">
              <span className="text-[#86868b]">Phone Numbers</span>
              <span className="text-[#f2e7d5]">{createdUser.phone_numbers.join(", ")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#86868b]">Location</span>
              <span className="text-[#f2e7d5]">
                {createdUser.adress.city}, {createdUser.adress.country}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onLoginWithAccount(createdUser)}
              className="flex-1 min-w-[200px] px-5 py-3.5 rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold text-sm hover:opacity-90 transition cursor-pointer shadow-lg text-center"
            >
              Sign In to Convene Now →
            </button>
            <button
              type="button"
              onClick={onBackToLogin}
              className="px-4 py-3.5 rounded-xl border border-white/10 text-xs text-[#86868b] hover:text-[#f2e7d5] transition cursor-pointer"
            >
              Return to Login Screen
            </button>
          </div>
        </div>
      ) : (
        /* REGISTRATION FORM (CLEAN, USER-FACING) */
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#f2e7d5] mb-1.5">
              Create an Account
            </h1>
            <p className="text-xs leading-relaxed text-[#86868b]">
              One account connects you to all conferences across author, reviewer, and chair roles.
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
            {/* 1. Name & Title */}
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:p-5 space-y-4">
              <span className="block text-xs font-semibold text-[#f2e7d5] uppercase tracking-wider">
                Personal Information
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#86868b] mb-1.5">
                    Title
                  </label>
                  <select
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3 py-2.5 text-xs outline-none focus:border-[#fcd386]"
                  >
                    {TITLE_OPTIONS.map((t) => (
                      <option key={t} value={t} className="bg-[#1e1e1f] text-white">
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-1.5">
                  <label className="block text-[11px] uppercase tracking-wider text-[#86868b] mb-1.5">
                    First Name
                  </label>
                  <input
                    type="text"
                    placeholder="First name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-sm outline-none focus:border-[#fcd386]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] uppercase tracking-wider text-[#86868b] mb-1.5">
                    Last Name
                  </label>
                  <input
                    type="text"
                    placeholder="Last name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-sm outline-none focus:border-[#fcd386]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#86868b] mb-1.5">
                  Affiliation
                </label>
                <input
                  type="text"
                  placeholder="University, research laboratory, or company"
                  value={affiliation}
                  onChange={(e) => setAffiliation(e.target.value)}
                  className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-sm outline-none focus:border-[#fcd386]"
                />
              </div>
            </div>

            {/* 2. Credentials */}
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:p-5 space-y-4">
              <span className="block text-xs font-semibold text-[#f2e7d5] uppercase tracking-wider">
                Sign-In Credentials
              </span>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#86868b] mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  placeholder="name@university.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-sm outline-none focus:border-[#fcd386]"
                />
              </div>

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

            {/* 3. Phone Numbers */}
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="block text-xs font-semibold text-[#f2e7d5] uppercase tracking-wider">
                  Contact Phone Numbers
                </span>
                <span className="text-[11px] text-[#86868b]">
                  {phoneNumbers.length} number{phoneNumbers.length === 1 ? "" : "s"} added
                </span>
              </div>

              {phoneNumbers.length > 0 && (
                <div className="space-y-1.5">
                  {phoneNumbers.map((phone, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-2 rounded-lg border border-white/5 bg-black/20 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-[#fcd386]">📞</span>
                        <span className="font-mono text-[#f2e7d5]">{phone}</span>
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
                  placeholder="+1 (555) 000-0000 or +90 (312) 000-0000"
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

            {/* 4. Address */}
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:p-5 space-y-4">
              <span className="block text-xs font-semibold text-[#f2e7d5] uppercase tracking-wider">
                Address
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#86868b] mb-1.5">
                    Country
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. United States"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-sm outline-none focus:border-[#fcd386]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#86868b] mb-1.5">
                    City
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Boston"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-sm outline-none focus:border-[#fcd386]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#86868b] mb-1.5">
                    Zip Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 02139"
                    value={zipCode}
                    onChange={(e) => setZipCode(e.target.value)}
                    className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-sm outline-none focus:border-[#fcd386]"
                  />
                </div>
              </div>
            </div>

            {/* Submit */}
            <div className="pt-2">
              <button
                type="submit"
                className="w-full py-4 px-6 rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold text-sm hover:opacity-90 transition cursor-pointer shadow-lg text-center"
              >
                Create Account
              </button>
            </div>

            <div className="text-center pt-2 text-xs text-[#86868b]">
              Already have an account?{" "}
              <button
                type="button"
                onClick={onBackToLogin}
                className="text-[#fcd386] hover:underline cursor-pointer font-medium"
              >
                Sign in
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
