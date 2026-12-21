import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { conferenceApi, type CommitteeInvitation } from "@/api/conferenceApi";
import { useAuth } from "@/context/AuthContext";
import { useConference } from "@/context/ConferenceContext";
import type { useInvitations } from "@/context/useInvitations";
import { ConferenceInspector } from "./admin/AdminResearchAreas";
import { AdminButton, AdminCell, AdminNotice, AdminTable, ConfirmAction, type AdminRow } from "./admin/AdminUI";

const date = (value?: string | null) => value ? value.slice(0, 16).replace("T", " ") + " UTC" : "Not set";

export function Invitations() {
  const inbox = useOutletContext<ReturnType<typeof useInvitations>>();
  const { activeRole, isSponsor } = useAuth();
  const { retryConferences, chairCatalog, authorManuscripts, authorManuscriptsError, loadingConferences } = useConference();
  const [selected, setSelected] = useState<number>();
  const [declining, setDeclining] = useState<CommitteeInvitation>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const request = inbox.requests.find(c => c.conferenceId === selected);

  async function respond(invitation: CommitteeInvitation, decision: "Accepted" | "Declined") {
    setBusy(true);
    setNotice("");
    setError("");
    try {
      await conferenceApi.respond(invitation.conferenceId, decision);
      inbox.resolved(invitation.conferenceId);
      setNotice(invitation.name + " invitation " + decision.toLowerCase() + ".");
      if (decision === "Accepted" && activeRole === "Reviewer") retryConferences();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your response.");
      inbox.reload();
    } finally {
      setDeclining(undefined);
      setBusy(false);
    }
  }

  const rows: AdminRow[] = inbox.invitations.map(invitation => ({
    key: "pc-" + invitation.conferenceId,
    cells: [
      <AdminCell
        title={invitation.name}
        detail={
          invitation.status === "Pending Approval"
            ? "Program committee invitation · Pending admin approval"
            : "Program committee invitation"
        }
      />,
      <AdminCell title="Review deadline" detail={date(invitation.reviewDeadline)} />,
      <div className="flex flex-wrap justify-end gap-2">
        <AdminButton disabled={busy} onClick={() => setDeclining(invitation)}>Decline</AdminButton>
        <AdminButton disabled={busy} variant="primary" onClick={() => void respond(invitation, "Accepted")}>Accept</AdminButton>
      </div>,
    ],
  }));

  for (const conf of inbox.requests) rows.push({
    key: "request-" + conf.conferenceId,
    cells: [
      <AdminCell title={conf.name} detail="Conference approval" />,
      <AdminCell title={conf.chairName} detail={date(conf.requestedAt)} />,
      <AdminButton onClick={() => setSelected(conf.conferenceId)}>Review</AdminButton>,
    ],
  });

  if (isSponsor) {
    for (const offer of inbox.offers) rows.push({
      key: "offer-" + offer.sponsorshipId,
      cells: [<AdminCell title={offer.conferenceName} detail="Sponsorship decision" />, offer.packageType, offer.status],
    });
  } else if (activeRole === "Chair") {
    for (const conf of chairCatalog) {
      if (conf.status !== "Pending Approval") rows.push({
        key: "conference-" + conf.conferenceId,
        cells: [<AdminCell title={conf.name} detail="Conference decision" />, conf.startDate, conf.status],
      });
    }
  } else if (activeRole === "Author") {
    for (const paper of authorManuscripts) {
      if (paper.status === "Accepted" || paper.status === "Rejected") rows.push({
        key: "paper-" + paper.id,
        cells: [<AdminCell title={paper.title} detail="Paper decision" />, paper.conference, paper.status],
      });
    }
  }

  const unavailable = inbox.failed || (!isSponsor && activeRole === "Author" && authorManuscriptsError);
  return <div className="admin-page">
    {notice && <AdminNotice onDismiss={() => setNotice("")}>{notice}</AdminNotice>}
    {error && <AdminNotice error onDismiss={() => setError("")}>{error}</AdminNotice>}
    {inbox.failed && <AdminNotice error>Could not load invitations. <button className="underline" onClick={inbox.reload}>Retry</button></AdminNotice>}
    <AdminTable label="Invitations" columns={[
      { label: "Notification", width: "40%" },
      { label: "Details", width: "30%" },
      { label: "Response", width: "30%", action: true },
    ]} rows={rows} empty={inbox.loading || loadingConferences ? "Loading..." : unavailable ? "Notifications unavailable." : "No invitations or updates."} />
    {declining && <ConfirmAction title="Decline invitation?" action="Decline"
      onCancel={() => setDeclining(undefined)} onConfirm={() => respond(declining, "Declined")}>
      Decline the program committee invitation for <strong>{declining.name}</strong>?
    </ConfirmAction>}
    {request && <ConferenceInspector request={request} onDismiss={() => setSelected(undefined)}
      onDecided={status => {
        inbox.resolved(request.conferenceId);
        setSelected(undefined);
        setNotice(request.name + " " + status.toLowerCase() + ".");
      }} />}
  </div>;
}
