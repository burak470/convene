import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  User,
  X,
} from "lucide-react";
import { chairApi, USE_MOCK } from "@/api";
import { resolveConferenceId } from "@/api/client";
import { conferenceApi } from "@/api/conferenceApi";
import type { PaperDecideItem } from "@/pages/chair/AcceptanceDecisions";
import type { SessionDTO, VenueDTO } from "@/types/models";

function formatDayLabel(isoDateTime: string): string {
  const datePart = isoDateTime.slice(0, 10);
  if (datePart === "2026-06-21") return "Day 1 (June 21)";
  if (datePart === "2026-06-22") return "Day 2 (June 22)";
  if (datePart === "2026-06-23") return "Day 3 (June 23)";
  return datePart;
}

function formatHm(isoDateTime: string): string {
  return isoDateTime.length >= 16 ? isoDateTime.slice(11, 16) : "09:00";
}

function dayToIsoDate(day?: string): string {
  if (!day) return "2026-06-21";
  if (/^\d{4}-\d{2}-\d{2}$/.test(day.trim())) return day.trim();
  if (day.includes("June 22") || day.includes("Day 2")) return "2026-06-22";
  if (day.includes("June 23") || day.includes("Day 3")) return "2026-06-23";
  return "2026-06-21";
}

function parseTimeRangeToIso(
  day?: string,
  timeRange?: string,
): { startTime: string; endTime: string } {
  const isoDate = dayToIsoDate(day);
  const parts = (timeRange || "09:30 – 12:00").split(/[–-]/).map((s) => s.trim());
  const startHm = /^\d{2}:\d{2}$/.test(parts[0] || "") ? parts[0] : "09:30";
  const endHm = /^\d{2}:\d{2}$/.test(parts[1] || "") ? parts[1] : "12:00";
  return {
    startTime: `${isoDate}T${startHm}:00`,
    endTime: `${isoDate}T${endHm}:00`,
  };
}

function getPaperScaleMax(paper: PaperDecideItem): number {
  if (paper.criteria && paper.criteria.length > 0) {
    return Number(
      (
        paper.criteria.reduce((acc, c) => acc + c.maxScore, 0) / paper.criteria.length
      ).toFixed(2),
    );
  }
  return 10;
}

export interface TrackSession {
  id: string;
  backendSessionId?: number;
  venueId?: number;
  trackName: string;
  sessionTitle: string;
  sessionChair?: string;
  day: string;
  timeRange: string;
  room: string;
  paperIds: number[];
  backendWarnings?: { authorId: number; authorName: string; conflictingSessionId: number; conflictingSessionTitle: string }[];
}

function mapSessionDtoToTrackSession(dto: SessionDTO): TrackSession {
  const day = formatDayLabel(dto.startTime);
  const startHm = formatHm(dto.startTime);
  const endHm = formatHm(dto.endTime);
  const primaryTrack = dto.trackName?.trim() || dto.papers[0]?.trackName || "General Track";

  return {
    id: `db-session-${dto.sessionId}`,
    backendSessionId: dto.sessionId,
    venueId: dto.venueId,
    trackName: primaryTrack,
    sessionTitle: dto.title,
    sessionChair: dto.sessionChair || undefined,
    day,
    timeRange: `${startHm} – ${endHm}`,
    room: dto.roomName,
    paperIds: dto.papers.map((p) => p.paperId),
    backendWarnings: dto.warnings || [],
  };
}

const initialTrackSessionsCatalog: Record<string, TrackSession[]> = {
  "SIGMOD 2026": [
    {
      id: "track-ses-1",
      trackName: "Storage Systems",
      sessionTitle: "Storage Systems & Flash Architectures",
      day: "Day 1 (June 21)",
      timeRange: "09:30 – 12:00",
      room: "Hall A (Grand Ballroom)",
      paperIds: [1],
    },
    {
      id: "track-ses-2",
      trackName: "Query Processing",
      sessionTitle: "Query Optimization & Execution Engines",
      day: "Day 1 (June 21)",
      timeRange: "14:00 – 15:30",
      room: "Hall B (Auditorium)",
      paperIds: [],
    },
    {
      id: "track-ses-3",
      trackName: "Data Mining",
      sessionTitle: "Vector Search & High-Dimensional Mining",
      day: "Day 2 (June 22)",
      timeRange: "09:30 – 11:30",
      room: "Hall C (Executive Room)",
      paperIds: [5],
    },
    {
      id: "track-ses-4",
      trackName: "Distributed Systems",
      sessionTitle: "Consensus Protocols & Distributed Ledgers",
      day: "Day 2 (June 22)",
      timeRange: "14:00 – 15:30",
      room: "Hall B (Auditorium)",
      paperIds: [],
    },
  ],
};

interface SessionScheduleProps {
  conference?: string;
  papers?: PaperDecideItem[];
  setPapers?: React.Dispatch<React.SetStateAction<PaperDecideItem[]>>;
}

export const SessionSchedule: React.FC<SessionScheduleProps> = ({
  conference = "SIGMOD 2026",
  papers = [],
  setPapers,
}) => {
  const [venues, setVenues] = useState<VenueDTO[]>([]);
  // The conference's own days: sessions must fall inside them (the backend and DB enforce it too).
  const [conferenceDates, setConferenceDates] = useState<{ start: string; end: string } | null>(null);
  const [conferenceTracks, setConferenceTracks] = useState<string[]>([]);
  const [trackSessions, setTrackSessions] = useState<TrackSession[]>(() => {
    if (!USE_MOCK) return [];
    return (
      initialTrackSessionsCatalog[conference] || [
        {
          id: "track-default-1",
          trackName: "Research Track",
          sessionTitle: "Research Track Session",
          day: "Day 1 (June 21)",
          timeRange: "09:30 – 12:00",
          room: "Main Auditorium",
          paperIds: [],
        },
      ]
    );
  });

  useEffect(() => {
    if (USE_MOCK || !conference) return;
    let cancelled = false;
    Promise.all([
      chairApi.listVenues(),
      chairApi.listSessions(conference),
      setPapers ? chairApi.listConferencePapers(conference) : Promise.resolve(null),
      conferenceApi.listChairConferences().catch(() => []),
    ])
      .then(([venueRows, sessionRows, paperRows, chaired]) => {
        if (cancelled) return;
        setVenues(venueRows);
        const own = chaired.find((c) => c.conferenceId === resolveConferenceId(conference));
        setConferenceDates(own ? { start: own.startDate.slice(0, 10), end: own.endDate.slice(0, 10) } : null);
        setConferenceTracks(own?.tracks?.map((t) => t.name).filter(Boolean) ?? []);
        setTrackSessions(sessionRows.map(mapSessionDtoToTrackSession));
        if (paperRows && setPapers) {
          setPapers(paperRows);
        }
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setToastMsg(`Failed to load schedule from backend: ${err.message}`);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [conference, setPapers]);

  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [selectedTrackFilter, setSelectedTrackFilter] = useState<string>("All Tracks");
  const [sessionSearchQuery, setSessionSearchQuery] = useState("");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Modal to assign an accepted paper to a session
  const [assignPaperSessionId, setAssignPaperSessionId] = useState<string | null>(null);
  const [assignModalError, setAssignModalError] = useState<string | null>(null);

  // Modal to create or edit session metadata
  const [sessionEditModal, setSessionEditModal] = useState<{
    isNew: boolean;
    id?: string;
    trackName: string;
    sessionTitle: string;
    sessionChair?: string;
    date: string;
    startTime: string;
    endTime: string;
    room: string;
  } | null>(null);
  const [sessionModalError, setSessionModalError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3800);
  };

  const acceptedPapers = useMemo(
    () => papers.filter((p) => p.decision === "Accept"),
    [papers],
  );

  const availableTracks = useMemo(() => {
    const set = new Set<string>();
    for (const t of conferenceTracks) {
      if (t.trim()) set.add(t.trim());
    }
    for (const p of papers) {
      if (p.track?.trim()) set.add(p.track.trim());
    }
    for (const s of trackSessions) {
      if (s.trackName?.trim() && s.trackName.trim() !== "General Track") {
        set.add(s.trackName.trim());
      }
    }
    return set.size > 0 ? Array.from(set) : ["General Track"];
  }, [conferenceTracks, papers, trackSessions]);

  const parseTimeRangeMinutes = (range: string): [number, number] | null => {
    const parts = range.split(/[–-]/).map((s) => s.trim());
    const toMin = (hm?: string) => {
      if (!hm || !/^\d{2}:\d{2}$/.test(hm)) return null;
      const [h, m] = hm.split(":").map(Number);
      return h * 60 + m;
    };
    const start = toMin(parts[0]);
    const end = toMin(parts[1]);
    if (start == null || end == null) return null;
    return [start, end];
  };

  const timesOverlap = (rangeA: string, rangeB: string): boolean => {
    const a = parseTimeRangeMinutes(rangeA);
    const b = parseTimeRangeMinutes(rangeB);
    if (!a || !b) return rangeA === rangeB;
    return a[0] < b[1] && a[1] > b[0];
  };

  // Room Overlap Detection: A room cannot host overlapping sessions
  const roomOverlaps = useMemo(() => {
    const list: string[] = [];
    for (let i = 0; i < trackSessions.length; i++) {
      for (let j = i + 1; j < trackSessions.length; j++) {
        const s1 = trackSessions[i];
        const s2 = trackSessions[j];
        if (
          s1.room.trim().toLowerCase() === s2.room.trim().toLowerCase() &&
          s1.day === s2.day &&
          timesOverlap(s1.timeRange, s2.timeRange)
        ) {
          list.push(
            `Room "${s1.room}" is double-booked between "${s1.sessionTitle}" (${s1.timeRange}) and "${s2.sessionTitle}" (${s2.timeRange}) on ${s1.day}.`,
          );
        }
      }
    }
    return list;
  }, [trackSessions]);

  // Parallel Presenting Author Conflict Detection
  const authorParallelConflicts = useMemo(() => {
    const list: string[] = [];
    const scheduled: {
      paperId: number;
      day: string;
      time: string;
      room: string;
      authors: string;
      title: string;
    }[] = [];

    for (const session of trackSessions) {
      for (const paperId of session.paperIds) {
        const p = papers.find((x) => x.id === paperId);
        if (p) {
          scheduled.push({
            paperId: p.id,
            day: session.day,
            time: session.timeRange,
            room: session.room,
            authors: p.authors,
            title: p.title,
          });
        }
      }
    }

    for (let i = 0; i < scheduled.length; i++) {
      for (let j = i + 1; j < scheduled.length; j++) {
        const a = scheduled[i];
        const b = scheduled[j];
        if (a.day === b.day && timesOverlap(a.time, b.time) && a.room !== b.room) {
          const authorsA = a.authors
            .split(",")
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean);
          const authorsB = new Set(
            b.authors
              .split(",")
              .map((s) => s.trim().toLowerCase())
              .filter(Boolean),
          );
          const common = authorsA.filter((author) => authorsB.has(author));
          if (common.length > 0) {
            list.push(
              `Author "${common.join(", ")}" has papers in overlapping sessions (${a.time} & ${b.time}): "${a.title.slice(0, 28)}..." (${a.room}) and "${b.title.slice(0, 28)}..." (${b.room}).`,
            );
          }
        }
      }
    }
    for (const session of trackSessions) {
      for (const w of session.backendWarnings ?? []) {
        const msg = `${w.authorName} has overlapping presentations in "${session.sessionTitle}" and "${w.conflictingSessionTitle}" (${session.day} ${session.timeRange}).`;
        const duplicate = list.some(
          (existing) => existing.includes(w.authorName) && existing.includes(session.sessionTitle) && existing.includes(w.conflictingSessionTitle),
        );
        if (!duplicate) {
          list.push(msg);
        }
      }
    }

    return list;
  }, [trackSessions, papers]);

  const getPaperSession = (paperId: number): TrackSession | null =>
    trackSessions.find((s) => s.paperIds.includes(paperId)) || null;

  const handleSaveSession = async (sessionData: {
    id?: string;
    trackName: string;
    sessionTitle: string;
    sessionChair?: string;
    date: string;
    startTime: string;
    endTime: string;
    room: string;
  }) => {
    const dayLabel = sessionData.date || "2027-06-21";
    const timeRangeLabel = `${sessionData.startTime || "09:30"} – ${sessionData.endTime || "12:00"}`;

    if (!USE_MOCK) {
      setSessionModalError(null);
      try {
        if (!sessionData.sessionTitle.trim()) {
          setSessionModalError("Please enter a session title.");
          return;
        }
        if (!sessionData.room.trim()) {
          setSessionModalError("Please select or enter a room / hall location.");
          return;
        }
        if (!sessionData.date || !sessionData.startTime || !sessionData.endTime) {
          setSessionModalError("Please choose a valid date, start time, and end time.");
          return;
        }
        if (sessionData.endTime <= sessionData.startTime) {
          setSessionModalError("End time must be after start time.");
          return;
        }
        if (
          conferenceDates &&
          (sessionData.date < conferenceDates.start || sessionData.date > conferenceDates.end)
        ) {
          setSessionModalError(
            `Session must take place within the conference dates (${conferenceDates.start} – ${conferenceDates.end}).`,
          );
          return;
        }

        let matchedVenue = venues.find(
          (v) => v.roomName.trim().toLowerCase() === sessionData.room.trim().toLowerCase(),
        );
        if (!matchedVenue) {
          const createdVenue = await chairApi.createVenue({
            roomName: sessionData.room.trim(),
            capacity: 150,
            building: "Main Convention Center",
          });
          if (createdVenue) {
            matchedVenue = createdVenue;
            setVenues((prev) => [...prev, createdVenue]);
          }
        }
        if (!matchedVenue) {
          setSessionModalError("Could not resolve venue for session.");
          return;
        }

        const startTime = `${sessionData.date}T${sessionData.startTime}:00`;
        const endTime = `${sessionData.date}T${sessionData.endTime}:00`;
        const existing = sessionData.id
          ? trackSessions.find((s) => s.id === sessionData.id)
          : undefined;

        const savedDto =
          existing?.backendSessionId != null
            ? await chairApi.updateSession(existing.backendSessionId, {
                title: sessionData.sessionTitle.trim(),
                trackName: sessionData.trackName.trim() || undefined,
                sessionChair: sessionData.sessionChair,
                startTime,
                endTime,
                venueId: matchedVenue.venueId,
              })
            : await chairApi.createSession(conference, {
                title: sessionData.sessionTitle.trim(),
                trackName: sessionData.trackName.trim() || undefined,
                sessionChair: sessionData.sessionChair,
                startTime,
                endTime,
                venueId: matchedVenue.venueId,
              });

        if (savedDto) {
          const refreshed = await chairApi.listSessions(conference);
          const mappedList = refreshed.map(mapSessionDtoToTrackSession);
          setTrackSessions(mappedList);
          const mapped =
            mappedList.find((s) => s.backendSessionId === savedDto.sessionId) ||
            mapSessionDtoToTrackSession(savedDto);
          if (existing) {
            if (savedDto.warnings && savedDto.warnings.length > 0) {
              const warnText = savedDto.warnings
                .map((w) => `${w.authorName} also presents in "${w.conflictingSessionTitle}"`)
                .join("; ");
              showToast(`Session updated — parallel presenting author warning: ${warnText}`);
            } else {
              showToast("Session updated.");
            }
          } else {
            setSelectedSessionId(mapped.id);
            showToast("Session created.");
          }
        }
        setSessionModalError(null);
        setSessionEditModal(null);
      } catch (err) {
        setSessionModalError(`Session rejected: ${(err as Error).message}`);
      }
      return;
    }

    if (sessionData.id) {
      setTrackSessions((prev) =>
        prev.map((s) =>
          s.id === sessionData.id
            ? {
                ...s,
                trackName: sessionData.trackName,
                sessionTitle: sessionData.sessionTitle,
                sessionChair: sessionData.sessionChair,
                day: dayLabel,
                timeRange: timeRangeLabel,
                room: sessionData.room,
              }
            : s,
        ),
      );
      showToast("Session updated.");
    } else {
      const newSession: TrackSession = {
        id: "ses-" + Date.now(),
        trackName: sessionData.trackName,
        sessionTitle: sessionData.sessionTitle,
        sessionChair: sessionData.sessionChair || "Prof. Jennifer Widom",
        day: dayLabel,
        timeRange: timeRangeLabel,
        room: sessionData.room,
        paperIds: [],
      };
      setTrackSessions((prev) => [...prev, newSession]);
      setSelectedSessionId(newSession.id);
      showToast("New session created.");
    }
    setSessionEditModal(null);
  };

  const handleDeleteSession = async (session: TrackSession) => {
    if (!window.confirm(`Delete session "${session.sessionTitle}"? Any assigned papers will be unassigned.`)) {
      return;
    }
    if (!USE_MOCK && session.backendSessionId != null) {
      try {
        await chairApi.deleteSession(session.backendSessionId);
        const refreshed = await chairApi.listSessions(conference);
        setTrackSessions(refreshed.map(mapSessionDtoToTrackSession));
        setSelectedSessionId(null);
        showToast(`Deleted session "${session.sessionTitle}".`);
      } catch (err) {
        showToast(`Failed to delete session: ${(err as Error).message}`);
      }
      return;
    }
    setTrackSessions((prev) => prev.filter((s) => s.id !== session.id));
    setSelectedSessionId(null);
    showToast(`Deleted session "${session.sessionTitle}".`);
  };

  const handleAssignPaper = async (sessionId: string, paperId: number) => {
    const targetSession = trackSessions.find((s) => s.id === sessionId);
    if (!targetSession) return;

    if (!USE_MOCK && targetSession.backendSessionId != null) {
      setAssignModalError(null);
      try {
        const res = await chairApi.assignPaperToSession(paperId, targetSession.backendSessionId);
        const refreshed = await chairApi.listSessions(conference);
        setTrackSessions(refreshed.map(mapSessionDtoToTrackSession));
        setAssignPaperSessionId(null);
        if (res.warnings.length > 0) {
          const warnText = res.warnings
            .map((w) => `${w.authorName} also presents in "${w.conflictingSessionTitle}"`)
            .join("; ");
          showToast(`Paper #${paperId} assigned, parallel author conflict: ${warnText}`);
        } else {
          showToast(`Paper #${paperId} assigned to "${targetSession.sessionTitle}".`);
        }
      } catch (err) {
        const msg = `Failed to assign paper: ${(err as Error).message}`;
        if (assignPaperSessionId !== null) {
          setAssignModalError(msg);
        } else {
          showToast(msg);
        }
      }
      return;
    }

    setTrackSessions((prev) =>
      prev.map((ses) => {
        const without = ses.paperIds.filter((id) => id !== paperId);
        if (ses.id === sessionId) {
          return { ...ses, paperIds: [...without, paperId] };
        }
        return { ...ses, paperIds: without };
      }),
    );
    setAssignPaperSessionId(null);
    showToast(`Paper #${paperId} assigned to "${targetSession.sessionTitle}".`);
  };

  const handleUnassignPaper = async (sessionId: string, paperId: number) => {
    if (!USE_MOCK) {
      try {
        await chairApi.assignPaperToSession(paperId, null);
        const refreshed = await chairApi.listSessions(conference);
        setTrackSessions(refreshed.map(mapSessionDtoToTrackSession));
        showToast(`Paper #${paperId} unassigned from session.`);
      } catch (err) {
        showToast(`Failed to unassign paper: ${(err as Error).message}`);
      }
      return;
    }

    setTrackSessions((prev) =>
      prev.map((ses) =>
        ses.id === sessionId
          ? { ...ses, paperIds: ses.paperIds.filter((id) => id !== paperId) }
          : ses,
      ),
    );
    showToast(`Paper #${paperId} unassigned from session.`);
  };

  const handleAutoAllocate = async () => {
    const unscheduled = acceptedPapers.filter((p) => getPaperSession(p.id) === null);
    if (unscheduled.length === 0) {
      showToast("All accepted papers are already assigned to sessions.");
      return;
    }

    if (!USE_MOCK) {
      let allocatedCount = 0;
      const warnings: string[] = [];
      for (const paper of unscheduled) {
        const targetSession =
          trackSessions.find((s) => s.trackName === paper.track && s.backendSessionId != null) ||
          trackSessions.find((s) => s.backendSessionId != null);
        if (targetSession?.backendSessionId != null) {
          try {
            const res = await chairApi.assignPaperToSession(
              paper.id,
              targetSession.backendSessionId,
            );
            allocatedCount++;
            for (const w of res.warnings) {
              warnings.push(`${w.authorName} (${w.conflictingSessionTitle})`);
            }
          } catch {
            // Skip any paper that fails allocation
          }
        }
      }
      if (allocatedCount > 0) {
        const refreshed = await chairApi.listSessions(conference);
        setTrackSessions(refreshed.map(mapSessionDtoToTrackSession));
        showToast(
          warnings.length > 0
            ? `Auto-assigned ${allocatedCount} papers with parallel author warnings: ${warnings.join("; ")}`
            : `Auto-assigned ${allocatedCount} accepted paper${allocatedCount === 1 ? "" : "s"} to sessions.`,
        );
      } else {
        showToast("No sessions available. Create a session first.");
      }
      return;
    }

    if (trackSessions.length === 0) {
      showToast("No sessions available. Create a session first.");
      return;
    }

    let allocatedCount = 0;
    const updated = trackSessions.map((s) => ({ ...s, paperIds: [...s.paperIds] }));
    for (const paper of unscheduled) {
      const target = updated.find((s) => s.trackName === paper.track) || updated[0];
      if (target) {
        target.paperIds.push(paper.id);
        allocatedCount++;
      }
    }
    setTrackSessions(updated);
    showToast(`Auto-assigned ${allocatedCount} accepted papers to sessions.`);
  };

  const filteredTrackSessions = trackSessions.filter((s) => {
    if (selectedTrackFilter !== "All Tracks" && s.trackName !== selectedTrackFilter) {
      return false;
    }
    if (sessionSearchQuery.trim()) {
      const q = sessionSearchQuery.toLowerCase();
      return (
        s.sessionTitle.toLowerCase().includes(q) ||
        s.trackName.toLowerCase().includes(q) ||
        s.room.toLowerCase().includes(q) ||
        s.day.toLowerCase().includes(q) ||
        s.timeRange.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const activeSession = selectedSessionId
    ? trackSessions.find((s) => s.id === selectedSessionId) || null
    : null;

  const assignModalSession = assignPaperSessionId
    ? trackSessions.find((s) => s.id === assignPaperSessionId) || null
    : null;

  return (
    <div className="space-y-5">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="px-4 py-3 rounded-xl border border-primary/40 bg-primary/10 text-xs text-primary flex items-center justify-between shadow-lg">
          <span>{toastMsg}</span>
          <button
            onClick={() => setToastMsg(null)}
            className="cursor-pointer ml-4 text-primary hover:opacity-80"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Constraint Warnings: Room Overlaps & Parallel Presenting Author Conflicts */}
      {(roomOverlaps.length > 0 || authorParallelConflicts.length > 0) && (
        <div className="space-y-2.5">
          {roomOverlaps.map((conflict, idx) => (
            <div
              key={`room-${idx}`}
              className="px-4 py-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs text-rose-200 flex items-start gap-2.5"
            >
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-rose-300">Room Schedule Conflict: </span>
                <span>{conflict}</span>
              </div>
            </div>
          ))}

          {authorParallelConflicts.map((conflict, idx) => (
            <div
              key={`author-${idx}`}
              className="px-4 py-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs text-amber-200 flex items-start gap-2.5"
            >
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-amber-300">
                  Parallel Presenting Author Warning:{" "}
                </span>
                <span>{conflict}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeSession ? (
        /* ========================================================================= */
        /* SESSION DETAILS VIEW                                                      */
        /* ========================================================================= */
        <div className="space-y-5">
          {/* Session Header */}
          <div className="p-5 rounded-2xl border border-line bg-panel space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setSelectedSessionId(null)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-heading px-3 py-1.5 rounded-lg border border-line hover:bg-raised transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to All Sessions
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const parsedRange = parseTimeRangeToIso(
                      activeSession.day,
                      activeSession.timeRange,
                    );
                    setSessionEditModal({
                      isNew: false,
                      id: activeSession.id,
                      trackName: activeSession.trackName,
                      sessionTitle: activeSession.sessionTitle,
                      sessionChair: activeSession.sessionChair,
                      date: dayToIsoDate(activeSession.day),
                      startTime: parsedRange.startTime.slice(11, 16),
                      endTime: parsedRange.endTime.slice(11, 16),
                      room: activeSession.room,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline text-xs text-copy hover:text-heading hover:bg-raised transition cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5 text-muted" />
                  Edit Session Info
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteSession(activeSession)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-500/30 text-xs text-rose-300 hover:bg-rose-500/10 transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
                <button
                  type="button"
                  onClick={() => setAssignPaperSessionId(activeSession.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-primary text-canvas text-xs font-semibold hover:opacity-90 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Assign Paper
                </button>
              </div>
            </div>

            <div className="border-t border-line pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-primary/15 text-primary border border-primary/30">
                    {activeSession.trackName}
                  </span>
                  <h2 className="text-xl font-semibold text-heading">
                    {activeSession.sessionTitle}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5 text-primary font-medium">
                    <Calendar className="w-3.5 h-3.5" />
                    {activeSession.day}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-heading">
                    <Clock className="w-3.5 h-3.5 text-muted" />
                    {activeSession.timeRange}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-muted" />
                    <strong className="text-heading font-medium">{activeSession.room}</strong>
                  </span>
                  {activeSession.sessionChair && (
                    <span className="inline-flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-muted" />
                      Chair:{" "}
                      <strong className="text-primary font-medium">
                        {activeSession.sessionChair}
                      </strong>
                    </span>
                  )}
                </div>
              </div>

              <div className="shrink-0 text-xs text-muted bg-subtle border border-line rounded-xl px-3.5 py-2">
                <span className="text-lg font-semibold text-heading mr-1.5">
                  {activeSession.paperIds.length}
                </span>
                Paper{activeSession.paperIds.length === 1 ? "" : "s"} Assigned
              </div>
            </div>
          </div>

          {/* Dual Panel: Assigned Papers (Left) & Track Accepted Papers (Right) */}
          <div className="grid lg:grid-cols-12 gap-5 items-start">
            {/* LEFT 7 COLUMNS: Assigned Papers in this Session */}
            <section className="lg:col-span-7 rounded-2xl border border-line bg-panel overflow-hidden">
              <div className="px-5 py-3.5 border-b border-line flex items-center justify-between gap-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-heading">
                  Assigned Papers ({activeSession.paperIds.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setAssignPaperSessionId(activeSession.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-subtle border border-outline hover:border-primary text-xs text-primary transition cursor-pointer font-medium"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Assign Paper
                </button>
              </div>

              {activeSession.paperIds.length === 0 ? (
                <div className="p-10 text-center space-y-3">
                  <p className="text-xs text-muted">
                    No papers assigned to this session yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => setAssignPaperSessionId(activeSession.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-canvas text-xs font-semibold hover:opacity-90 transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Assign Paper
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-line">
                  {activeSession.paperIds.map((paperId) => {
                    const paper = papers.find((p) => p.id === paperId);
                    if (!paper) {
                      return (
                        <div
                          key={paperId}
                          className="px-5 py-3.5 flex items-center justify-between gap-3 text-xs text-muted"
                        >
                          <span>Paper #{paperId}</span>
                          <button
                            type="button"
                            onClick={() => handleUnassignPaper(activeSession.id, paperId)}
                            className="px-2.5 py-1 rounded-lg border border-rose-500/30 text-rose-300 hover:bg-rose-500/10 transition cursor-pointer"
                          >
                            Unassign
                          </button>
                        </div>
                      );
                    }

                    const isTrackMatch = paper.track === activeSession.trackName;
                    const scaleMax = getPaperScaleMax(paper);

                    return (
                      <div
                        key={paper.id}
                        className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-subtle/50 transition"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[11px] font-mono text-primary font-semibold">
                              #{paper.id}
                            </span>
                            <span className="text-sm font-medium text-heading">{paper.title}</span>
                            {isTrackMatch ? (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                Track Match
                              </span>
                            ) : (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                {paper.track}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-muted">
                            {paper.authors} · Score:{" "}
                            <span className="text-heading font-medium">
                              {paper.avgScore}/{scaleMax}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleUnassignPaper(activeSession.id, paper.id)}
                          className="px-3 py-1.5 text-xs rounded-lg border border-rose-500/30 text-rose-300 hover:bg-rose-500/10 transition cursor-pointer shrink-0 self-end sm:self-center"
                        >
                          Unassign
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* RIGHT 5 COLUMNS: Accepted Papers for this Track */}
            <section className="lg:col-span-5 rounded-2xl border border-line bg-panel overflow-hidden">
              <div className="px-5 py-3.5 border-b border-line">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-heading">
                  Accepted Papers ({activeSession.trackName})
                </h3>
              </div>

              <div className="divide-y divide-line max-h-[560px] overflow-y-auto">
                {acceptedPapers
                  .filter((p) => p.track === activeSession.trackName)
                  .map((p) => {
                    const assignedSession = getPaperSession(p.id);
                    const isHere = assignedSession?.id === activeSession.id;
                    const scaleMax = getPaperScaleMax(p);

                    return (
                      <div key={p.id} className="px-5 py-3.5 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] font-mono text-primary">#{p.id}</span>
                              <span className="text-xs font-medium text-heading truncate">
                                {p.title}
                              </span>
                            </div>
                            <div className="text-[11px] text-muted mt-0.5 truncate">
                              {p.authors}
                            </div>
                          </div>
                          <span className="text-xs font-semibold text-primary shrink-0">
                            {p.avgScore}/{scaleMax}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          {isHere ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-full border border-emerald-500/30">
                              <CheckCircle2 className="w-3 h-3" />
                              Assigned to this session
                            </span>
                          ) : assignedSession ? (
                            <span className="text-[11px] text-muted bg-subtle px-2 py-0.5 rounded-full border border-line truncate">
                              In {assignedSession.sessionTitle}
                            </span>
                          ) : (
                            <span className="text-[11px] text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded-full border border-amber-500/30">
                              Unassigned
                            </span>
                          )}

                          {!isHere && (
                            <button
                              type="button"
                              onClick={() => handleAssignPaper(activeSession.id, p.id)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline cursor-pointer shrink-0"
                            >
                              {assignedSession ? "Move here" : "Assign"}
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}

                {acceptedPapers.filter((p) => p.track === activeSession.trackName).length === 0 && (
                  <div className="p-8 text-center text-xs text-muted">
                    No accepted papers found in "{activeSession.trackName}". Use{" "}
                    <strong className="text-heading">Assign Paper</strong> to assign from any track.
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      ) : (
        /* ========================================================================= */
        /* SESSIONS OVERVIEW                                                         */
        /* ========================================================================= */
        <div className="space-y-5">
          {/* Header & Actions */}
          <div className="p-5 rounded-2xl border border-line bg-panel flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-lg font-semibold text-heading">Program Sessions</h2>
                <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-primary/15 text-primary border border-primary/30">
                  {conference}
                </span>
              </div>
              <p className="text-xs text-muted mt-1">
                Select a session to edit its details or assign accepted papers.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
              <button
                type="button"
                onClick={handleAutoAllocate}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-outline bg-subtle hover:bg-raised text-heading text-xs font-medium cursor-pointer transition"
                title="Automatically assign unassigned accepted papers to sessions matching their track"
              >
                <Sparkles className="w-3.5 h-3.5 text-primary" />
                Auto-Assign Papers
              </button>
              <button
                type="button"
                onClick={() => {
                  const firstDay = trackSessions[0]?.day ? dayToIsoDate(trackSessions[0].day) : "";
                  const defaultDate = conferenceDates
                    ? firstDay >= conferenceDates.start && firstDay <= conferenceDates.end
                      ? firstDay
                      : conferenceDates.start
                    : firstDay || "2027-06-21";
                  setSessionEditModal({
                    isNew: true,
                    trackName: availableTracks[0] || acceptedPapers[0]?.track || "General Track",
                    sessionTitle: "New Conference Session",
                    date: defaultDate,
                    startTime: "09:30",
                    endTime: "12:00",
                    room: venues[0]?.roomName || "Hall A (Grand Ballroom)",
                  });
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-canvas text-xs font-semibold hover:opacity-90 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                New Session
              </button>
            </div>
          </div>

          {/* Search & Track Filter Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs w-full sm:w-auto">
              {["All Tracks", ...Array.from(new Set(trackSessions.map((s) => s.trackName)))].map(
                (t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSelectedTrackFilter(t)}
                    className={`px-3 py-1.5 rounded-xl text-xs transition cursor-pointer shrink-0 font-medium ${
                      selectedTrackFilter === t
                        ? "bg-primary text-canvas font-semibold"
                        : "bg-panel border border-line text-muted hover:text-heading"
                    }`}
                  >
                    {t}
                  </button>
                ),
              )}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search title, room, date..."
                value={sessionSearchQuery}
                onChange={(e) => setSessionSearchQuery(e.target.value)}
                className="w-full bg-panel border border-line rounded-xl pl-8 pr-3 py-1.5 text-xs text-heading placeholder-muted focus:outline-none focus:border-primary transition"
              />
            </div>
          </div>

          {/* Sessions List */}
          <div className="space-y-3">
            {filteredTrackSessions.map((session) => (
              <div
                key={session.id}
                onClick={() => setSelectedSessionId(session.id)}
                className="group rounded-2xl border border-line bg-panel hover:bg-raised/60 hover:border-primary/50 p-4 transition cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
                  {/* Date & Time Badge */}
                  <div className="shrink-0 flex flex-col items-center justify-center px-3.5 py-2.5 rounded-xl bg-subtle border border-line min-w-[136px] text-center">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-primary">
                      <Calendar className="w-3 h-3 shrink-0" />
                      <span className="truncate">{session.day}</span>
                    </div>
                    <div className="text-xs font-medium text-heading mt-1 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-muted shrink-0" />
                      <span>{session.timeRange}</span>
                    </div>
                  </div>

                  {/* Session Identity */}
                  <div className="min-w-0 space-y-1 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary/15 text-primary border border-primary/30">
                        {session.trackName}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-muted">
                        <MapPin className="w-3 h-3" />
                        <span className="text-copy">{session.room}</span>
                      </span>
                      {session.sessionChair && (
                        <span className="inline-flex items-center gap-1 text-xs text-muted">
                          <User className="w-3 h-3" />
                          <span>{session.sessionChair}</span>
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-semibold text-heading group-hover:text-primary transition truncate">
                      {session.sessionTitle}
                    </h3>
                  </div>
                </div>

                {/* Right: Assigned Paper Count & Open Action */}
                <div className="shrink-0 flex items-center justify-between md:justify-end gap-5 border-t md:border-t-0 md:border-l border-line pt-3 md:pt-0 md:pl-5">
                  <div className="inline-flex items-center gap-1.5 text-xs text-copy">
                    <FileText className="w-3.5 h-3.5 text-muted" />
                    <span className="font-semibold text-heading">{session.paperIds.length}</span>
                    <span className="text-muted">
                      paper{session.paperIds.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs text-primary font-medium group-hover:translate-x-0.5 transition-transform">
                    Manage
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>

          {filteredTrackSessions.length === 0 && (
            <div className="p-12 text-center rounded-2xl border border-line bg-panel space-y-3">
              <p className="text-sm text-muted">No conference sessions match your filter.</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedTrackFilter("All Tracks");
                  setSessionSearchQuery("");
                }}
                className="px-4 py-2 rounded-xl border border-outline text-xs text-heading hover:bg-raised transition cursor-pointer"
              >
                Clear Filter
              </button>
            </div>
          )}
        </div>
      )}

      {/* MODAL: Assign Accepted Paper to Session */}
      {assignModalSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="relative w-full max-w-[560px] rounded-2xl border border-outline bg-panel p-6 text-copy shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-line pb-3">
              <div>
                <h4 className="text-base font-semibold text-heading">Assign Paper to Session</h4>
                <p className="text-xs text-muted mt-0.5">
                  {assignModalSession.sessionTitle} · {assignModalSession.day} ·{" "}
                  {assignModalSession.timeRange} ({assignModalSession.room})
                </p>
              </div>
              <button
                onClick={() => {
                  setAssignModalError(null);
                  setAssignPaperSessionId(null);
                }}
                className="text-muted hover:text-heading cursor-pointer p-1 rounded-lg hover:bg-raised transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {assignModalError && (
              <div className="px-3.5 py-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs text-rose-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span className="flex-1">{assignModalError}</span>
                <button
                  type="button"
                  onClick={() => setAssignModalError(null)}
                  className="text-rose-300 hover:text-rose-100 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {[...acceptedPapers]
                .sort((a, b) => {
                  const aInThis = assignModalSession.paperIds.includes(a.id) ? 1 : 0;
                  const bInThis = assignModalSession.paperIds.includes(b.id) ? 1 : 0;
                  if (aInThis !== bInThis) return aInThis - bInThis;
                  const aMatch = a.track === assignModalSession.trackName ? 0 : 1;
                  const bMatch = b.track === assignModalSession.trackName ? 0 : 1;
                  return aMatch - bMatch;
                })
                .map((p) => {
                  const currentSession = getPaperSession(p.id);
                  const alreadyHere = currentSession?.id === assignModalSession.id;
                  const isTrackMatch = p.track === assignModalSession.trackName;
                  const scaleMax = getPaperScaleMax(p);

                  return (
                    <div
                      key={p.id}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition ${
                        alreadyHere
                          ? "border-emerald-500/30 bg-emerald-500/5"
                          : "border-line bg-subtle/60 hover:border-primary/40"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[11px] font-mono text-primary font-semibold">
                            #{p.id}
                          </span>
                          <span className="text-xs font-semibold text-heading truncate">
                            {p.title}
                          </span>
                          {isTrackMatch && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                              Track Match
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-muted mt-0.5">
                          {p.track} · {p.authors} · {p.avgScore}/{scaleMax}
                        </div>
                        {currentSession && !alreadyHere && (
                          <div className="text-[10px] text-amber-300 mt-1">
                            Currently in "{currentSession.sessionTitle}" — assigning will move it
                            here.
                          </div>
                        )}
                      </div>

                      {alreadyHere ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300 shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Assigned
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAssignPaper(assignModalSession.id, p.id)}
                          className="px-3 py-1.5 rounded-lg bg-primary text-canvas text-xs font-semibold hover:opacity-90 transition cursor-pointer shrink-0"
                        >
                          {currentSession ? "Move" : "Assign"}
                        </button>
                      )}
                    </div>
                  );
                })}

              {acceptedPapers.length === 0 && (
                <div className="py-8 text-center text-xs text-muted">
                  No accepted papers available. Accept papers in Acceptance Decisions first.
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-line flex justify-end">
              <button
                type="button"
                onClick={() => setAssignPaperSessionId(null)}
                className="px-4 py-1.5 text-xs rounded-xl border border-outline text-heading hover:bg-raised cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Create / Edit Session */}
      {sessionEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="relative w-full max-w-[500px] rounded-2xl border border-outline bg-panel p-6 text-copy shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h4 className="text-base font-semibold text-heading">
                {sessionEditModal.isNew ? "Create New Session" : "Edit Session Details"}
              </h4>
              <button
                type="button"
                onClick={() => {
                  setSessionModalError(null);
                  setSessionEditModal(null);
                }}
                className="text-muted hover:text-heading cursor-pointer p-1 rounded-lg hover:bg-raised transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {sessionModalError && (
              <div className="px-3.5 py-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs text-rose-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span className="flex-1">{sessionModalError}</span>
                <button
                  type="button"
                  onClick={() => setSessionModalError(null)}
                  className="text-rose-300 hover:text-rose-100 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="text-heading font-medium block mb-1">Session Title</label>
                <input
                  type="text"
                  value={sessionEditModal.sessionTitle}
                  onChange={(e) =>
                    setSessionEditModal({ ...sessionEditModal, sessionTitle: e.target.value })
                  }
                  className="w-full bg-subtle border border-outline rounded-xl px-3 py-2 text-xs text-heading focus:outline-none focus:border-primary"
                  placeholder="e.g. Session 1: Core Database Engines"
                />
              </div>

              <div>
                <label className="text-heading font-medium block mb-1">Track</label>
                <select
                  value={sessionEditModal.trackName}
                  onChange={(e) =>
                    setSessionEditModal({ ...sessionEditModal, trackName: e.target.value })
                  }
                  className="w-full bg-subtle border border-outline rounded-xl px-3 py-2 text-xs text-heading focus:outline-none focus:border-primary cursor-pointer"
                >
                  {!availableTracks.includes(sessionEditModal.trackName) &&
                    sessionEditModal.trackName.trim() !== "" && (
                      <option value={sessionEditModal.trackName}>
                        {sessionEditModal.trackName}
                      </option>
                    )}
                  {availableTracks.map((track) => (
                    <option key={track} value={track}>
                      {track}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-heading font-medium block mb-1">Session Chair</label>
                <input
                  type="text"
                  value={sessionEditModal.sessionChair || ""}
                  onChange={(e) =>
                    setSessionEditModal({ ...sessionEditModal, sessionChair: e.target.value })
                  }
                  className="w-full bg-subtle border border-outline rounded-xl px-3 py-2 text-xs text-heading focus:outline-none focus:border-primary"
                  placeholder="e.g. Prof. Jennifer Widom"
                />
              </div>

              <div>
                <label className="text-heading font-medium block mb-1">Room / Hall Location</label>
                <input
                  type="text"
                  list="session-venue-options"
                  value={sessionEditModal.room}
                  onChange={(e) =>
                    setSessionEditModal({ ...sessionEditModal, room: e.target.value })
                  }
                  className="w-full bg-subtle border border-outline rounded-xl px-3 py-2 text-xs text-heading focus:outline-none focus:border-primary"
                  placeholder="Select or type a room/hall..."
                />
                <datalist id="session-venue-options">
                  {Array.from(
                    new Set([
                      ...venues.map((v) => v.roomName),
                      ...trackSessions.map((s) => s.room),
                    ]),
                  ).map((roomName) => (
                    <option key={roomName} value={roomName} />
                  ))}
                </datalist>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-heading font-medium block mb-1">Date</label>
                  <input
                    type="date"
                    min={conferenceDates?.start}
                    max={conferenceDates?.end}
                    value={sessionEditModal.date}
                    onChange={(e) =>
                      setSessionEditModal({ ...sessionEditModal, date: e.target.value })
                    }
                    className="w-full bg-subtle border border-outline rounded-xl px-3 py-2 text-xs text-heading focus:outline-none focus:border-primary [color-scheme:dark]"
                  />
                  {conferenceDates && (
                    <p className="mt-1 text-[11px] text-muted">
                      Conference runs {conferenceDates.start} – {conferenceDates.end}
                    </p>
                  )}
                </div>
                <div>
                  <label className="text-heading font-medium block mb-1">Start Time</label>
                  <input
                    type="time"
                    value={sessionEditModal.startTime}
                    onChange={(e) =>
                      setSessionEditModal({ ...sessionEditModal, startTime: e.target.value })
                    }
                    className="w-full bg-subtle border border-outline rounded-xl px-3 py-2 text-xs text-heading focus:outline-none focus:border-primary [color-scheme:dark]"
                  />
                </div>
                <div>
                  <label className="text-heading font-medium block mb-1">End Time</label>
                  <input
                    type="time"
                    value={sessionEditModal.endTime}
                    onChange={(e) =>
                      setSessionEditModal({ ...sessionEditModal, endTime: e.target.value })
                    }
                    className="w-full bg-subtle border border-outline rounded-xl px-3 py-2 text-xs text-heading focus:outline-none focus:border-primary [color-scheme:dark]"
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-line flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSessionModalError(null);
                  setSessionEditModal(null);
                }}
                className="px-4 py-2 text-xs rounded-xl border border-outline text-heading hover:bg-raised cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSaveSession(sessionEditModal)}
                className="px-4 py-2 text-xs rounded-xl bg-primary text-canvas font-semibold hover:opacity-90 cursor-pointer"
              >
                Save Session
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SessionSchedule;
