import { useEffect, useState, type FormEvent } from "react";
import { conferenceApi } from "@/api/conferenceApi";
import { sponsorshipApi } from "@/api/sponsorshipApi";
import { Dialog } from "@/components/Dialog";
import type { ConferenceSummaryDTO } from "@/types/models";
import type { PackageCatalogDto, SponsorPortfolioResponse, SponsorshipOverviewDto, TrackOptionDto } from "@/types/sponsorship";
import {
  AdminButton as Button, AdminCell as Cell, AdminDetails as Details, AdminFilters as Filters,
  AdminNotice as Notice, AdminSearch as Search, AdminStatus as Status, AdminTable as Table, ConfirmAction, FormActions,
} from "@/pages/admin/AdminUI";

type Tab = "apply" | "my_sponsorships";
export interface SponsorPortalProps {
  tab: Tab;
  onTabChange: (tab: Tab) => void;
}

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 });
const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });
const formatDate = (value: string) => date.format(new Date(value));
const message = (error: unknown) => error instanceof Error ? error.message : "Could not load sponsorships.";
const filters = ["All", "Pending", "Approved", "Rejected"].map(id => ({ id, label: id }));
type Opportunity = { conference: ConferenceSummaryDTO; packages: PackageCatalogDto[]; pending: boolean };

async function catalog() {
  const [conferences, packages, portfolio] = await Promise.all([
    conferenceApi.listSponsorable(), sponsorshipApi.getCatalogPackages(), sponsorshipApi.getMyPortfolio(),
  ]);
  const pending = new Set(portfolio.applications.filter(item => item.status === "Pending").map(item => item.conferenceId));
  return conferences.map(conference => ({
    conference, pending: pending.has(conference.conferenceId), packages: packages.filter(pkg => pkg.conferenceId === conference.conferenceId),
  }));
}

export function SponsorPortal({ tab, onTabChange }: SponsorPortalProps) {
  const [notice, setNotice] = useState("");
  const [retry, setRetry] = useState(0);
  const apply = tab === "apply";
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);
  return <>
    <h1 className="page-title">{apply ? "Apply for sponsorship" : "My sponsorships"}</h1>
    <div className="admin-page">
      {!apply && notice && <Notice onDismiss={() => setNotice("")}>{notice}</Notice>}
      {apply ? <Catalog key={retry} retry={() => setRetry(n => n + 1)} submitted={item => {
        setNotice("Application submitted for " + item.conferenceName + ".");
        onTabChange("my_sponsorships");
      }} /> : <Portfolio key={retry} withdrawn={name => {
        setNotice("Application withdrawn for " + name + ".");
        setRetry(n => n + 1);
      }} retry={() => setRetry(n => n + 1)} apply={() => {
        setNotice("");
        onTabChange("apply");
      }} />}
    </div>
  </>;
}

function LoadError({ error, retry }: { error: string; retry: () => void }) {
  return <Notice error>{error} <Button onClick={retry}>Retry</Button></Notice>;
}

function Catalog({ submitted, retry }: { submitted: (item: SponsorshipOverviewDto) => void; retry: () => void }) {
  const [rows, setRows] = useState<Opportunity[]>();
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Opportunity>();
  useEffect(() => {
    let live = true;
    catalog().then(data => { if (live) setRows(data); })
      .catch(err => { if (live) setError(message(err)); });
    return () => { live = false; };
  }, []);
  if (error) return <LoadError error={error} retry={retry} />;
  const query = search.trim().toLowerCase();
  const visible = rows?.filter(({ conference: c, packages }) =>
    [c.name, c.locationCity, c.locationCountry, c.researchArea, ...c.tracks.map(t => t.name), ...packages.map(p => p.packageType)]
      .some(value => value?.toLowerCase().includes(query)));
  return <>
    <div className="admin-toolbar">
      <Search label="Search conferences" value={search} onChange={setSearch} />
      <Button onClick={retry}>Refresh</Button>
    </div>
    <Table label="Sponsorship opportunities" columns={[
      { label: "Conference", width: "38%" }, { label: "Dates", width: "25%" },
      { label: "Packages", width: "19%" }, { label: "Actions", width: "18%", action: true },
    ]} rows={(visible ?? []).map(row => {
      const { conference: c, packages } = row;
      const min = Math.min(...packages.map(p => p.packageCost));
      const full = !c.tracks.length || (packages.length > 0 && packages.every(p => p.spotsRemaining === 0));
      return { key: c.conferenceId, cells: [
        <Cell title={c.name} detail={[c.locationCity, c.locationCountry].filter(Boolean).join(", ")} />,
        <Cell title={formatDate(c.startDate)} detail={"Until " + formatDate(c.endDate)} />,
        <Cell title={packages.length ? packages.map(p => p.packageType).join(", ") : "General"}
          detail={packages.length && min > 0 ? "From " + money.format(min) : "Open offer"} />,
        <Button variant="primary" disabled={full || row.pending} onClick={() => setSelected(row)}>{row.pending ? "Pending" : full ? "Unavailable" : "Apply"}</Button>,
      ] };
    })} empty={!rows ? "Loading conferences…" : query ? "No matching conferences." : "No conferences are accepting sponsorships."} />
    {selected && <Application row={selected} submitted={submitted} close={() => setSelected(undefined)} />}
  </>;
}

function Application({ row, submitted, close }: {
  row: Opportunity; submitted: (item: SponsorshipOverviewDto) => void; close: () => void;
}) {
  const { conference, packages } = row;
  const [pkg, setPackage] = useState(packages.find(p => p.spotsRemaining !== 0));
  const [tracks, setTracks] = useState<TrackOptionDto[]>();
  const [trackError, setTrackError] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const minimum = Math.max(0.01, pkg?.packageCost ?? 0);
  useEffect(() => {
    let live = true;
    sponsorshipApi.getSponsorProfile().then(profile => {
      if (live) setEmail(current => current || profile.emails[0] || "");
    }).catch(() => { /* Manual email entry remains available. */ });
    return () => { live = false; };
  }, []);
  useEffect(() => {
    let live = true;
    if (pkg) sponsorshipApi.getPackageTracks(pkg.packageId)
      .then(data => { if (live) setTracks(data); })
      .catch(err => { if (live) setTrackError(message(err)); });
    return () => { live = false; };
  }, [pkg]);
  const options = pkg ? tracks : conference.tracks.map(t => ({ ...t, namingTaken: false }));
  const available = options?.some(t => !pkg?.hasNamingRights || !t.namingTaken);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !available) return;
    const data = new FormData(event.currentTarget);
    const offer = {
      offeredAmount: Number(data.get("amount")), contactName: String(data.get("contact")).trim(),
      contactEmail: email.trim(), notes: String(data.get("notes")).trim(),
      preferredTrackIds: data.getAll("track").map(Number),
    };
    if (!offer.contactName) return setError("Enter a contact name.");
    if (!offer.preferredTrackIds.length) return setError("Select at least one preferred track.");
    setBusy(true);
    setError("");
    try {
      const item = pkg
        ? await sponsorshipApi.submitSponsorshipDto({ ...offer, packageId: pkg.packageId })
        : await sponsorshipApi.submitGeneralOffer(conference.conferenceId, offer);
      submitted(item);
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  }

  return <Dialog title={conference.name} onDismiss={close} busy={busy} size="wide">
    <form onSubmit={submit}>
      <fieldset className="admin-form-grid" disabled={busy}>
        <label className="admin-field">Package
          <select value={pkg?.packageId ?? ""} disabled={packages.length < 2} onChange={event => {
            setTracks(undefined);
            setTrackError("");
            setError("");
            setPackage(packages.find(p => p.packageId === Number(event.target.value)));
          }}>
            {!packages.length && <option value="">General sponsorship</option>}
            {packages.map(p => <option key={p.packageId} value={p.packageId} disabled={p.spotsRemaining === 0}>
              {p.packageType}{p.packageCost ? " · " + money.format(p.packageCost) : ""}{p.spotsRemaining === 0 ? " (full)" : ""}
            </option>)}
          </select>
        </label>
        <label className="admin-field">Offer (USD)
          <input key={pkg?.packageId ?? "general"} type="number" name="amount" min={minimum} max="9999999999.99"
            defaultValue={pkg?.packageCost || ""} step="0.01" required />
        </label>
        {pkg?.description && <p className="admin-muted admin-field-wide">{pkg.description}</p>}
        {pkg?.benefits && pkg.benefits !== pkg.description && <p className="admin-muted admin-field-wide">{pkg.benefits}</p>}
        <label className="admin-field">Contact name<input name="contact" required maxLength={160} autoComplete="name" /></label>
        <label className="admin-field">Contact email<input value={email} onChange={event => setEmail(event.target.value)}
          type="email" required maxLength={254} autoComplete="email" /></label>
        <fieldset className="admin-field-wide" key={pkg?.packageId ?? "general"}>
          <legend>Preferred tracks</legend>
          {trackError ? <Notice error>{trackError}</Notice> : !options ? <p>Loading tracks…</p> :
            <div className="admin-reviewer-list">{options.map(t => {
              const taken = pkg?.hasNamingRights && t.namingTaken;
              return <label key={t.trackId}><input type="checkbox" name="track" value={t.trackId} disabled={taken} />
                {t.name}{taken && <span className="admin-muted">Naming rights taken</span>}</label>;
            })}</div>}
          {options && !available && <p className="admin-muted">No tracks available for this package.</p>}
        </fieldset>
        <label className="admin-field admin-field-wide">Notes (optional)<textarea name="notes" rows={2} maxLength={10000} /></label>
      </fieldset>
      {error && <Notice error>{error}</Notice>}
      <FormActions action="Submit application" busy={busy} disabled={!available} onDismiss={close} />
    </form>
  </Dialog>;
}

function Portfolio({ retry, apply, withdrawn }: { withdrawn: (name: string) => void; retry: () => void; apply: () => void }) {
  const [data, setData] = useState<SponsorPortfolioResponse>();
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [selected, setSelected] = useState<SponsorshipOverviewDto>();
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    let live = true;
    sponsorshipApi.getMyPortfolio().then(result => { if (live) setData(result); })
      .catch(err => { if (live) setError(message(err)); });
    return () => { live = false; };
  }, []);
  if (error) return <LoadError error={error} retry={retry} />;
  if (!data) return <p role="status">Loading sponsorships…</p>;
  const { summary, applications } = data;
  const visible = applications.filter(item => (status === "All" || status === item.status) &&
    [item.conferenceName, item.packageType].some(value => value.toLowerCase().includes(search.trim().toLowerCase())));
  return <>
    <dl className="admin-summary">
      {Object.entries({
        "Total pledged": money.format(summary.totalPledged), Approved: summary.approvedPackages,
        Pending: summary.pendingDecisions, "Confirmed booths": summary.confirmedBooths,
      }).map(([label, value]) => <div className="admin-metric" key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
    <div className="directory-toolbar">
      <Search label="Search sponsorships" value={search} onChange={setSearch} />
      <Filters label="Application status" options={filters} value={status} onChange={setStatus} />
      <Button onClick={retry}>Refresh</Button>
    </div>
    <Table label="My sponsorships" columns={[
      { label: "Conference", width: "38%" }, { label: "Offer", width: "25%" },
      { label: "Status", width: "19%" }, { label: "Actions", width: "18%", action: true },
    ]} rows={visible.map(item => ({ key: item.sponsorshipId, cells: [
      <Cell title={item.conferenceName} detail={item.packageType} />,
      <Cell title={money.format(item.offeredAmount)} detail={formatDate(item.contractDate)} />,
      <Status status={item.status} />,
      <Button onClick={() => setSelected(item)}>View details</Button>,
    ] }))} empty={applications.length ? "No matching sponsorships." : "No applications yet."} />
    {!applications.length && <div><Button variant="primary" onClick={apply}>Browse conferences</Button></div>}
    {selected && confirming && selected.status === "Pending" && <ConfirmAction
      title="Withdraw application?" action="Withdraw application" onCancel={() => setConfirming(false)}
      onConfirm={async () => {
        await sponsorshipApi.withdrawApplication(selected.sponsorshipId);
        withdrawn(selected.conferenceName);
      }}>
      Withdraw your {selected.packageType} offer for <strong>{selected.conferenceName}</strong>? You can apply again afterwards.
    </ConfirmAction>}
    {selected && !confirming && <Dialog title={selected.conferenceName} onDismiss={() => setSelected(undefined)}>
      <Details items={[
        { label: "Status", value: <Status status={selected.status} /> },
        { label: "Package", value: selected.packageType },
        { label: "Offer", value: money.format(selected.offeredAmount) },
        { label: "Submitted", value: formatDate(selected.contractDate) },
        { label: "Preferred tracks", value: selected.preferredTracks.join(", ") },
        ...(selected.assignedTrackName ? [{ label: "Assigned track", value: selected.assignedTrackName }] : []),
        ...(selected.awardTitle ? [{ label: "Award", value: selected.awardTitle }] : []),
        { label: "Contact", value: [selected.contactName, selected.contactEmail].filter(Boolean).join(" · ") },
        ...(selected.notes ? [{ label: "Notes", value: selected.notes }] : []),
      ]} />
      {selected.status === "Pending" && <footer>
        <Button variant="danger" onClick={() => setConfirming(true)}>Withdraw application</Button>
      </footer>}
    </Dialog>}
  </>;
}
