import { useState } from "react";
import { Btn, Card } from "@/components/ui";

export const Create = () => {
  const [confName, setConfName] = useState("SIGMOD 2026");
  const [city, setCity] = useState("Ankara");
  const [country, setCountry] = useState("Türkiye");
  const [venue, setVenue] = useState("Bilkent Main Hall");
  const [subDeadline, setSubDeadline] = useState("2026-02-01");
  const [revDeadline, setRevDeadline] = useState("2026-03-15");
  const [cameraReadyDeadline, setCameraReadyDeadline] = useState("2026-04-15");

  // Tracks (CS 353 PDF: 2.a)
  const [tracks, setTracks] = useState(["Storage Systems", "Query Processing", "Data Mining", "Distributed Systems"]);
  const [newTrackInput, setNewTrackInput] = useState("");

  // Review Criteria (CS 353 PDF: 2.a)
  const [criteria, setCriteria] = useState([
    { name: "Originality & Novelty", checked: true },
    { name: "Technical Quality & Rigor", checked: true },
    { name: "Empirical Evaluation & Benchmarking", checked: true },
    { name: "Clarity & Presentation", checked: true },
    { name: "Ethical Considerations & Reproducibility", checked: false },
  ]);

  // Submission Limits (CS 353 PDF: 2.a)
  const [maxSubmissionsPerAuthor, setMaxSubmissionsPerAuthor] = useState(3);
  const [maxReviewerWorkload, setMaxReviewerWorkload] = useState(6);

  // PC Committee Invitations & Status (CS 353 PDF: 2.a)
  const [committee, setCommittee] = useState([
    { name: "Dr. Ahmet Yılmaz", inst: "Bilkent University", status: "Accepted" },
    { name: "Prof. Wei Chen", inst: "Tsinghua University", status: "Accepted" },
    { name: "Dr. Marco Rossi", inst: "ETH Zurich", status: "Pending" },
    { name: "Dr. Sarah Kaya", inst: "METU", status: "Declined" },
  ]);
  const [inviteInput, setInviteInput] = useState("");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handleAddTrack = () => {
    if (!newTrackInput.trim() || tracks.includes(newTrackInput.trim())) return;
    setTracks([...tracks, newTrackInput.trim()]);
    setNewTrackInput("");
    showNotification(`Track "${newTrackInput.trim()}" added.`);
  };

  const handleRemoveTrack = (t: string) => {
    setTracks(tracks.filter((x) => x !== t));
  };

  const handleInvitePC = () => {
    if (!inviteInput.trim()) return;
    setCommittee([...committee, { name: inviteInput.trim(), inst: "Invited Institution", status: "Pending" }]);
    setInviteInput("");
    showNotification(`Invitation sent to ${inviteInput.trim()}. Status: Pending.`);
  };

  const handleRemovePC = (name: string) => {
    setCommittee(committee.filter((c) => c.name !== name));
  };

  const handleToggleCriterion = (idx: number) => {
    const updated = [...criteria];
    updated[idx].checked = !updated[idx].checked;
    setCriteria(updated);
  };

  return (
    <div className="space-y-6">
      {toastMsg && (
        <div className="p-4 rounded-xl border border-[#fcd386]/30 bg-[#fcd386]/10 text-xs text-[#fcd386] flex items-center justify-between">
          <span>{toastMsg}</span>
          <button onClick={() => setToastMsg(null)} className="cursor-pointer font-bold ml-4">✕</button>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <Card title="1. Conference Metadata & Venue">
            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[#86868b] block mb-1">Conference Name *</label>
                <input
                  type="text"
                  value={confName}
                  onChange={(e) => setConfName(e.target.value)}
                  className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2 text-xs outline-none focus:border-[#fcd386]"
                />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[#86868b] block mb-1">Venue / Physical Hall</label>
                <input
                  type="text"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2 text-xs outline-none focus:border-[#fcd386]"
                />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[#86868b] block mb-1">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2 text-xs outline-none focus:border-[#fcd386]"
                />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[#86868b] block mb-1">Country</label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2 text-xs outline-none focus:border-[#fcd386]"
                />
              </div>
            </div>
          </Card>

          <Card title="2. Deadlines Schedule">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[#86868b] block mb-1">Submission Deadline</label>
                <input
                  type="date"
                  value={subDeadline}
                  onChange={(e) => setSubDeadline(e.target.value)}
                  className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3 py-2 text-xs outline-none focus:border-[#fcd386]"
                />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[#86868b] block mb-1">Review Deadline</label>
                <input
                  type="date"
                  value={revDeadline}
                  onChange={(e) => setRevDeadline(e.target.value)}
                  className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3 py-2 text-xs outline-none focus:border-[#fcd386]"
                />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[#86868b] block mb-1">Camera-Ready Deadline</label>
                <input
                  type="date"
                  value={cameraReadyDeadline}
                  onChange={(e) => setCameraReadyDeadline(e.target.value)}
                  className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3 py-2 text-xs outline-none focus:border-[#fcd386]"
                />
              </div>
            </div>
          </Card>

          <Card title="3. Research Tracks">
            <div className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="New track title (e.g. Distributed Consensus)..."
                  value={newTrackInput}
                  onChange={(e) => setNewTrackInput(e.target.value)}
                  className="flex-1 rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2 text-xs outline-none focus:border-[#fcd386]"
                />
                <Btn solid onClick={handleAddTrack}>+ Add Track</Btn>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {tracks.map((t) => (
                  <span key={t} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/5 border border-white/10 text-xs text-[#f2e7d5]">
                    <span>{t}</span>
                    <button onClick={() => handleRemoveTrack(t)} className="text-[#86868b] hover:text-rose-400 cursor-pointer ml-1">✕</button>
                  </span>
                ))}
              </div>
            </div>
          </Card>

          <Card title="4. Review Criteria Configuration">
            <p className="text-xs text-[#86868b] mb-3">
              Select standard review rubrics evaluated by committee members during paper peer review.
            </p>
            <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
              {criteria.map((c, idx) => (
                <div
                  key={c.name}
                  onClick={() => handleToggleCriterion(idx)}
                  className={`p-3 rounded-xl border cursor-pointer transition flex items-center justify-between ${
                    c.checked ? "bg-[#fcd386]/10 border-[#fcd386]/40 text-[#f2e7d5]" : "bg-black/20 border-white/5 text-[#86868b]"
                  }`}
                >
                  <span className="font-medium">{c.name}</span>
                  <span className={`text-xs ${c.checked ? "text-[#fcd386] font-bold" : "text-[#86868b]"}`}>
                    {c.checked ? "✓ Included" : "+ Enable"}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card title="5. Submission & Workload Limits">
            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[#86868b] block mb-1">
                  Max Submissions Per Author
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={maxSubmissionsPerAuthor}
                    onChange={(e) => setMaxSubmissionsPerAuthor(parseInt(e.target.value) || 1)}
                    className="w-24 rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3 py-2 text-xs outline-none focus:border-[#fcd386] font-mono text-center"
                  />
                  <span className="text-[#86868b]">papers / author max</span>
                </div>
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[#86868b] block mb-1">
                  Max Reviewer Workload Cap
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={15}
                    value={maxReviewerWorkload}
                    onChange={(e) => setMaxReviewerWorkload(parseInt(e.target.value) || 1)}
                    className="w-24 rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3 py-2 text-xs outline-none focus:border-[#fcd386] font-mono text-center"
                  />
                  <span className="text-[#86868b]">papers / reviewer max</span>
                </div>
              </div>
            </div>
          </Card>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Card title="Program Committee Invitations">
            <p className="text-xs text-[#86868b] mb-3">
              Invite faculty and researchers to join the PC. Track invitation acceptance or decline statuses.
            </p>
            <div className="flex gap-2 mb-4">
              <input
                placeholder="Search or invite reviewer..."
                value={inviteInput}
                onChange={(e) => setInviteInput(e.target.value)}
                className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3 py-2 text-xs outline-none focus:border-[#fcd386]"
              />
              <Btn solid onClick={handleInvitePC}>Invite</Btn>
            </div>

            <div className="divide-y divide-white/5 max-h-[440px] overflow-y-auto pr-1">
              {committee.map((pc) => (
                <div key={pc.name} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-medium text-[#f2e7d5]">{pc.name}</div>
                    <div className="text-[11px] text-[#86868b]">{pc.inst}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                        pc.status === "Accepted"
                          ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                          : pc.status === "Declined"
                          ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                          : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                      }`}
                    >
                      {pc.status}
                    </span>
                    <button
                      onClick={() => handleRemovePC(pc.name)}
                      className="text-[#86868b] hover:text-white cursor-pointer px-1 text-sm"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 pt-4 border-t border-white/10 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => showNotification("✓ Conference successfully chartered and submitted to Admin for directory publication.")}
                className="w-full py-3 rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold text-xs cursor-pointer hover:opacity-90 transition shadow-lg text-center"
              >
                Charter Conference →
              </button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
