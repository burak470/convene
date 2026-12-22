import { Dialog } from "@/components/Dialog";
import { CircleCheck } from "lucide-react";
import { createContext, useContext, useId, useState, type FormEvent, type ReactNode } from "react";

type Errors = Record<string, string>;
type Defaults = Record<string, string>;
const Fields = createContext<{ errors: Errors; defaults: Defaults }>({ errors: {}, defaults: {} });

export interface RegistrationProps {
  onBackToLogin: () => void;
  onBusy: (busy: boolean) => void;
}

type FormProps = RegistrationProps & {
  demo: Defaults;
  children: ReactNode;
  kind: "academic" | "sponsor";
  save: (data: FormData) => Promise<string>;
};

export function read(data: FormData, name: string) {
  return String(data.get(name) ?? "").trim();
}

export function contacts(data: FormData, prefix: string) {
  return Array.from(data.keys()).filter(key => key.startsWith(prefix + ".")).map(key => read(data, key));
}

function validate(form: HTMLFormElement, minimum: number) {
  const errors: Errors = {};
  const seen = new Set<string>();
  for (const field of form.elements) {
    if (!(field instanceof HTMLInputElement) || !field.name || field.disabled) continue;
    const { name, value, validity } = field;
    const trimmed = value.trim();
    if (field.required && !trimmed) errors[name] = "This field is required.";
    else if (validity.typeMismatch) errors[name] = field.type === "email" ? "Enter a valid email." : "Enter a valid URL.";
    else if (name === "password" && value.length < minimum) errors[name] = "Use at least " + minimum + " characters.";
    else if (name === "confirm" && value !== form.querySelector<HTMLInputElement>('[name="password"]')?.value) {
      errors[name] = "Passwords do not match.";
    } else if (name.startsWith("phone.") || name.startsWith("email.")) {
      const key = name.split(".")[0] + ":" + trimmed.toLowerCase();
      if (seen.has(key)) errors[name] = "Already added.";
      seen.add(key);
    }
  }
  return errors;
}

function reveal(element: HTMLElement) {
  element.focus({ preventScroll: true });
  element.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "center" });
}

export function RegistrationForm({ children, kind, save, demo, onBackToLogin, onBusy }: FormProps) {
  const minimum = kind === "academic" ? 8 : 6;
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState("");
  const [created, setCreated] = useState("");
  const [saving, setSaving] = useState(false);
  const [show, setShow] = useState(false);
  const [demoVersion, setDemoVersion] = useState(0);

  function mark(form: HTMLFormElement, issues: Errors) {
    setErrors(issues);
    const field = form.elements.namedItem(Object.keys(issues)[0]);
    if (field instanceof HTMLElement) requestAnimationFrame(() => reveal(field));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    const issues = validate(form, minimum);
    setMessage("");
    if (Object.keys(issues).length) {
      mark(form, issues);
      return;
    }
    setErrors({});
    const data = new FormData(form);
    setSaving(true);
    onBusy(true);
    try {
      setCreated(await save(data));
    } catch (error) {
      const text = error instanceof Error ? error.message : "Registration failed. Try again.";
      const match = text.match(/^([\w.]+)(?:\[(\d+)\])?: (.+)$/);
      const key = match?.[1];
      const prefix = key === "phone_numbers" || key === "phone_number" ? "phone"
        : key === "email" && kind === "sponsor" ? "email" : undefined;
      const name = prefix ? Array.from(data.keys()).filter(k => k.startsWith(prefix + "."))[Number(match?.[2] ?? 0)] : key;
      if (name && match && form.elements.namedItem(name)) mark(form, { [name]: match[3] });
      else if (/duplicate value|duplicate record|email already/i.test(text)) {
        mark(form, { [kind === "academic" ? "email" : "email.0"]: "This email may already be registered." });
      } else setMessage(text);
    } finally {
      setSaving(false);
      onBusy(false);
    }
  }

  if (created) return (
    <Dialog size="compact" title="Account created" onDismiss={onBackToLogin}>
      <p className="flex items-center gap-3">
        <CircleCheck size={22} className="text-accent" />
        <span>{created} is ready. Sign in with your {kind === "sponsor" ? "corporate " : ""}email.</span>
      </p>
      <footer><button className="action primary" onClick={onBackToLogin}>Go to login</button></footer>
    </Dialog>
  );

  return (
    <form noValidate className="registration mt-6" onSubmit={submit}
      onInput={e => {
        setMessage("");
        if (Object.keys(errors).length) setErrors(validate(e.currentTarget, minimum));
      }}>
      <Fields.Provider value={{ errors, defaults: demoVersion ? demo : {} }}>
        <fieldset key={demoVersion} disabled={saving} className="grid min-w-0 gap-4">
          {children}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field name="password" label="Password" type={show ? "text" : "password"} maxLength={128}
              autoComplete="new-password" placeholder={minimum + "+ characters"}
              action={<button className="auth-link text-xs" type="button" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>} />
            <Field name="confirm" label="Confirm password" type={show ? "text" : "password"} maxLength={128} autoComplete="new-password" />
          </div>
          {message && <p role="alert" className="text-sm text-rose-300">{message}</p>}
          <button className="auth-primary mt-1" type="submit">{saving ? "Creating…" : "Create account"}</button>
          <div className="flex justify-between text-sm">
            <button type="button" className="auth-link" onClick={onBackToLogin}>← Back to login</button>
            <button type="button" className="cursor-pointer hover:text-white" onClick={() => {
              setErrors({});
              setMessage("");
              setDemoVersion(v => v + 1);
            }}>Fill demo data</button>
          </div>
        </fieldset>
      </Fields.Provider>
    </form>
  );
}

type FieldProps = {
  name: string;
  label: string;
  options?: string[];
  action?: ReactNode;
  type?: string;
  maxLength?: number;
  autoComplete?: string;
  placeholder?: string;
  required?: boolean;
  defaultValue?: string;
};

export function Field({ name, label, options, action, defaultValue, required = true, ...input }: FieldProps) {
  const id = useId();
  const { errors, defaults } = useContext(Fields);
  const error = errors[name];
  const props = {
    name, id, required, className: "auth-input", defaultValue: defaults[name] ?? defaultValue,
    "aria-invalid": Boolean(error), "aria-describedby": error ? id + "-error" : undefined,
  };
  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex items-center justify-between text-[13px] text-copy">
        <label htmlFor={id} className={error ? "text-rose-300" : ""}>{label}</label>
        {action}
      </div>
      {options ? (
        <select {...props}>{options.map(item => <option key={item}>{item}</option>)}</select>
      ) : <input {...props} {...input} />}
      {error && <p id={id + "-error"} role="alert" className="mt-1 text-xs text-rose-300">{error}</p>}
    </div>
  );
}

export function Contacts({ kind }: { kind: "email" | "phone" }) {
  const { defaults } = useContext(Fields);
  const [rows, setRows] = useState(defaults[kind + ".1"] ? [0, 1] : [0]);
  const email = kind === "email";
  const title = email ? "Corporate email" : "Phone number";
  return (
    <div className="min-w-0 space-y-3">
      {rows.map((row, i) => (
        <Field key={row} name={kind + "." + row} label={i ? title + " " + (i + 1) : title}
          type={email ? "email" : "tel"} autoComplete={email ? "email" : "tel"} maxLength={email ? 254 : 30}
          action={i ? (
            <button type="button" className="auth-link text-xs" onClick={() => setRows(rows.filter(r => r !== row))}>Remove</button>
          ) : (
            <button type="button" className="auth-link text-xs" disabled={rows.length >= 10}
              onClick={() => setRows([...rows, Math.max(...rows) + 1])}>+ Add</button>
          )} />
      ))}
    </div>
  );
}
