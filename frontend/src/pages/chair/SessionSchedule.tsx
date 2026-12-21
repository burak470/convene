import React, { useEffect, useState } from "react";
import { chairApi, USE_MOCK } from "@/api";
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

function parseTimeRangeToIso(day?: string, timeRange?: string): { startTime: string; endTime: string } {
  const isoDate = dayToIsoDate(day);
  const parts = (timeRange || "09:30 – 12:00").split(/[–-]/).map((s) => s.trim());
  const startHm = /^\d{2}:\d{2}$/.test(parts[0] || "") ? parts[0] : "09:30";
  const endHm = /^\d{2}:\d{2}$/.test(parts[1] || "") ? parts[1] : "12:00";
  return {
    startTime: `${isoDate}T${startHm}:00`,
    endTime: `${isoDate}T${endHm}:00`,
  };
}

function mapSessionDtoToTrackSession(dto: SessionDTO): TrackSession {
  const day = formatDayLabel(dto.startTime);
  const startHm = formatHm(dto.startTime);
  const endHm = formatHm(dto.endTime);
  const primaryTrack = dto.papers[0]?.trackName || "General Track";

  const paperSlots: SessionSlot[] = dto.papers.map((p, idx) => ({
    id: `db-slot-${dto.sessionId}-${p.paperId}-${idx}`,
    day,
    startTime: startHm,
    endTime: endHm,
    room: dto.roomName,
    paperId: p.paperId,
    notes: p.trackName,
  }));

  // Ensure at least one open slot so the chair can easily assign additional papers from the UI
  paperSlots.push({
    id: `open-slot-${dto.sessionId}`,
    day,
    startTime: startHm,
    endTime: endHm,
    room: dto.roomName,
    paperId: null,
    notes: "Open Presentation Slot",
  });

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
    slots: paperSlots,
  };
}

export interface PaperDecideItem {
  id: number;
  title: string;
  track: string;
  authors: string;
  avgScore: string;
  decision: "Accept" | "Reject" | "Pending";
  reviews: {
    reviewer: string;
    inst: string;
    score: number;
    recommendation: string;
    summary: string;
    strengths: string;
    weaknesses: string;
    rubric: { novelty: number; rigor: number; evaluation: number; clarity: number };
  }[];
}

export interface SessionSlot {
  id: string;
  day: string;
  startTime: string;
  endTime: string;
  room: string;
  paperId: number | null;
  notes?: string;
}

export interface TrackSession {
  id: string;
  backendSessionId?: number;
  venueId?: number;
  trackName: string;
  sessionTitle: string;
  sessionChair?: string;
  day?: string;
  timeRange?: string;
  room: string;
  slots: SessionSlot[];
}


export const getSessionTiming = (session: TrackSession) => {
  if (session.slots && session.slots.length > 0) {
    const days = Array.from(new Set(session.slots.map((s) => s.day).filter(Boolean)));
    const dayStr = days.join(", ") || session.day || "Day 1 (June 21)";
    const sortedStarts = [...session.slots].map((s) => s.startTime).filter(Boolean).sort();
    const sortedEnds = [...session.slots].map((s) => s.endTime).filter(Boolean).sort();
    const start = sortedStarts[0] || "09:00";
    const end = sortedEnds[sortedEnds.length - 1] || "12:00";
    return {
      day: dayStr,
      time: start + " – " + end,
    };
  }
  return {
    day: session.day || "Day 1 (June 21)",
    time: session.timeRange || "09:30 – 12:00",
  };
};

export const initialTrackSessionsCatalog: Record<string, TrackSession[]> = {
  "SIGMOD 2026": [
    {
      id: "track-ses-1",
      trackName: "Storage Systems",
      sessionTitle: "Storage Systems & Flash Architectures",
      day: "Day 1 (June 21)", timeRange: "09:30 – 12:00",
      room: "Hall A (Grand Ballroom)",
      slots: [
        {
          id: "slot-1",
          day: "Day 1 (June 21)",
          startTime: "09:30",
          endTime: "10:15",
          room: "Hall A (Grand Ballroom)",
          paperId: 1, // "Adaptive Indexing for Streaming Data"
          notes: "Opening Research Presentation",
        },
        {
          id: "slot-2",
          day: "Day 1 (June 21)",
          startTime: "10:15",
          endTime: "11:00",
          room: "Hall A (Grand Ballroom)",
          paperId: null,
          notes: "Open Presentation Slot",
        },
        {
          id: "slot-3",
          day: "Day 1 (June 21)",
          startTime: "11:15",
          endTime: "12:00",
          room: "Hall A (Grand Ballroom)",
          paperId: null,
          notes: "Open Presentation Slot",
        },
      ],
    },
    {
      id: "track-ses-2",
      trackName: "Query Processing",
      sessionTitle: "Query Optimization & Execution Engines",
      day: "Day 1 (June 21)", timeRange: "14:00 – 15:30",
      room: "Hall B (Auditorium)",
      slots: [
        {
          id: "slot-4",
          day: "Day 1 (June 21)",
          startTime: "14:00",
          endTime: "14:45",
          room: "Hall B (Auditorium)",
          paperId: null,
          notes: "Ready for learned query execution papers",
        },
        {
          id: "slot-5",
          day: "Day 1 (June 21)",
          startTime: "14:45",
          endTime: "15:30",
          room: "Hall B (Auditorium)",
          paperId: null,
          notes: "Open Presentation Slot",
        },
      ],
    },
    {
      id: "track-ses-3",
      trackName: "Data Mining",
      sessionTitle: "Vector Search & High-Dimensional Mining",
      day: "Day 2 (June 22)", timeRange: "09:30 – 11:30",
      room: "Hall C (Executive Room)",
      slots: [
        {
          id: "slot-6",
          day: "Day 2 (June 22)",
          startTime: "09:30",
          endTime: "10:15",
          room: "Hall C (Executive Room)",
          paperId: 5, // "Vector Search with Graph Indexes in High Dimensions"
          notes: "High-Dimensional Vector Presentation",
        },
        {
          id: "slot-7",
          day: "Day 2 (June 22)",
          startTime: "10:15",
          endTime: "11:00",
          room: "Hall C (Executive Room)",
          paperId: null,
          notes: "Open Presentation Slot",
        },
      ],
    },
    {
      id: "track-ses-4",
      trackName: "Distributed Systems",
      sessionTitle: "Consensus Protocols & Distributed Ledgers",
      day: "Day 2 (June 22)", timeRange: "14:00 – 15:30",
      room: "Hall B (Auditorium)",
      slots: [
        {
          id: "slot-8",
          day: "Day 2 (June 22)",
          startTime: "14:00",
          endTime: "14:45",
          room: "Hall B (Auditorium)",
          paperId: null,
          notes: "Open Presentation Slot",
        },
      ],
    },
    {
      id: "track-ses-5",
      trackName: "Database Hardware Acceleration",
      sessionTitle: "GPU & FPGA Hardware Co-Design",
      day: "Day 3 (June 23)", timeRange: "10:00 – 11:30",
      room: "Hall D (Tech Lab)",
      slots: [
        {
          id: "slot-9",
          day: "Day 3 (June 23)",
          startTime: "10:00",
          endTime: "10:45",
          room: "Hall D (Tech Lab)",
          paperId: null,
          notes: "Open Presentation Slot",
        },
      ],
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

  // Track sessions state for the current conference
  const [trackSessions, setTrackSessions] = useState<TrackSession[]>(() => {
    if (!USE_MOCK) return [];
    return (
      initialTrackSessionsCatalog[conference] || [
        {
          id: "track-default-1",
          trackName: "Research Track",
          sessionTitle: "Research Track Session",
          day: "Day 1 (June 21)", timeRange: "09:30 – 12:00",
          room: "Main Auditorium",
          slots: [
            {
              id: "default-slot-1",
              day: "Day 1 (June 21)",
              startTime: "09:30",
              endTime: "10:15",
              room: "Main Auditorium",
              paperId: null,
            },
          ],
        },
      ]
    );
  });

  useEffect(() => {
    if (USE_MOCK) return;
    let cancelled = false;
    Promise.all([
      chairApi.listVenues(),
      chairApi.listSessions(conference),
      setPapers ? chairApi.listConferencePapers(conference) : Promise.resolve(null),
    ])
      .then(([venueRows, sessionRows, paperRows]) => {
        if (cancelled) return;
        setVenues(venueRows);
        setTrackSessions(sessionRows.map(mapSessionDtoToTrackSession));
        if (paperRows && setPapers) {
          setPapers(paperRows);
        }
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setToastMsg(`✕ Failed to load schedule from backend: ${err.message}`);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [conference, setPapers]);

  // Navigation state: null = sessions overview (only sessions displayed); string = active session ID (viewing details)
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);

  const [selectedTrackFilter, setSelectedTrackFilter] = useState<string>("All Tracks");
  const [sessionSearchQuery, setSessionSearchQuery] = useState("");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Unified Slot Modal State (only one logical action: Add or Edit Time Slot)
  const [slotModalOpen, setSlotModalOpen] = useState(false);
  const [editingSlotInfo, setEditingSlotInfo] = useState<{
    sessionId: string;
    slotId?: string;
    day: string;
    startTime: string;
    endTime: string;
    room: string;
    paperId: number | null;
    notes: string;
  } | null>(null);

  // Modal to assign an accepted paper to a slot
  const [assignPaperModal, setAssignPaperModal] = useState<{
    sessionId: string;
    slotId: string;
    slotDay: string;
    slotTime: string;
    slotRoom: string;
    trackName: string;
  } | null>(null);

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

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Accepted papers derived from chair acceptance decisions
  const acceptedPapers = papers.filter((p) => p.decision === "Accept");

  // Room Overlap Detection: A room cannot host overlapping sessions (CS 353 PDF: 2.e.i)
  const roomOverlaps = React.useMemo(() => {
    const list: string[] = [];
    for (let i = 0; i < trackSessions.length; i++) {
      for (let j = i + 1; j < trackSessions.length; j++) {
        const s1 = trackSessions[i];
        const s2 = trackSessions[j];
        if (s1.room.trim().toLowerCase() === s2.room.trim().toLowerCase()) {
          const t1 = getSessionTiming(s1);
          const t2 = getSessionTiming(s2);
          if (t1.day === t2.day && t1.time === t2.time) {
            list.push(`Room "${s1.room}" is double-booked between "${s1.sessionTitle}" and "${s2.sessionTitle}" on ${t1.day} (${t1.time}).`);
          }
        }
      }
    }
    return list;
  }, [trackSessions]);

  // Parallel Presenting Author Conflict Detection: Chair is warned if an author has papers in parallel sessions (CS 353 PDF: 2.e.i)
  const authorParallelConflicts = React.useMemo(() => {
    const list: string[] = [];
    const scheduled: { paperId: number; day: string; time: string; room: string; authors: string; title: string }[] = [];
    for (const session of trackSessions) {
      for (const slot of session.slots) {
        if (slot.paperId) {
          const p = papers.find((x) => x.id === slot.paperId);
          if (p) {
            scheduled.push({
              paperId: p.id,
              day: slot.day || session.day || "Day 1 (June 21)",
              time: `${slot.startTime}–${slot.endTime}`,
              room: slot.room || session.room,
              authors: p.authors,
              title: p.title,
            });
          }
        }
      }
    }

    for (let i = 0; i < scheduled.length; i++) {
      for (let j = i + 1; j < scheduled.length; j++) {
        const a = scheduled[i];
        const b = scheduled[j];
        if (a.day === b.day && a.time === b.time && a.room !== b.room) {
          const authorsA = a.authors.split(",").map((s) => s.trim().toLowerCase());
          const authorsB = b.authors.split(",").map((s) => s.trim().toLowerCase());
          const common = authorsA.filter((author) => authorsB.some((oth) => oth.includes(author) || author.includes(oth)));
          if (common.length > 0) {
            list.push(`Author "${common.join(", ")}" has papers scheduled in two parallel sessions at ${a.time}: "${a.title.slice(0, 24)}..." in ${a.room} and "${b.title.slice(0, 24)}..." in ${b.room}!`);
          }
        }
      }
    }
    return list;
  }, [trackSessions, papers]);

  // Helper to find which slot a paper is currently scheduled into
  const getPaperScheduleInfo = (paperId: number) => {
    for (const session of trackSessions) {
      for (const slot of session.slots) {
        if (slot.paperId === paperId) {
          return { session, slot };
        }
      }
    }
    return null;
  };

  // Metrics
  const scheduledPapersCount = acceptedPapers.filter((p) => getPaperScheduleInfo(p.id) !== null).length;
  const unscheduledPapersCount = acceptedPapers.length - scheduledPapersCount;
  const totalSlotsCount = trackSessions.reduce((acc, s) => acc + s.slots.length, 0);

  // Single, unified handler for adding a time slot (scoped to target session)
  const handleOpenAddSlot = (preferredSessionId?: string) => {
    const targetId =
      preferredSessionId || selectedSessionId || (trackSessions[0] ? trackSessions[0].id : "");
    const defaultSession = trackSessions.find((s) => s.id === targetId) || trackSessions[0];

    setEditingSlotInfo({
      sessionId: defaultSession ? defaultSession.id : "",
      day: "Day 1 (June 21)",
      startTime: "14:00",
      endTime: "14:45",
      room: defaultSession ? defaultSession.room : "Hall A (Grand Ballroom)",
      paperId: null,
      notes: "Research Presentation",
    });
    setSlotModalOpen(true);
  };

  const handleOpenEditSlot = (sessionId: string, slot: SessionSlot) => {
    setEditingSlotInfo({
      sessionId,
      slotId: slot.id,
      day: slot.day,
      startTime: slot.startTime,
      endTime: slot.endTime,
      room: slot.room,
      paperId: slot.paperId,
      notes: slot.notes || "",
    });
    setSlotModalOpen(true);
  };

  const handleSaveSlot = async () => {
    if (!editingSlotInfo || !editingSlotInfo.sessionId) return;

    const { sessionId, slotId, day, startTime, endTime, room, paperId, notes } = editingSlotInfo;
    const targetSession = trackSessions.find((s) => s.id === sessionId);

    if (!USE_MOCK && targetSession?.backendSessionId != null && paperId !== null) {
      try {
        const res = await chairApi.assignPaperToSession(paperId, targetSession.backendSessionId);
        const refreshed = await chairApi.listSessions(conference);
        setTrackSessions(refreshed.map(mapSessionDtoToTrackSession));
        setSlotModalOpen(false);
        setEditingSlotInfo(null);
        if (res.warnings.length > 0) {
          const warnText = res.warnings
            .map((w) => `${w.authorName} also presents in "${w.conflictingSessionTitle}"`)
            .join("; ");
          showToast(`⚠️ Paper #${paperId} assigned, parallel author conflict: ${warnText}`);
        } else {
          showToast(`✓ Paper #${paperId} assigned to session in database.`);
        }
      } catch (err) {
        showToast(`❌ Failed to save slot assignment: ${(err as Error).message}`);
      }
      return;
    }

    setTrackSessions((prev) =>
      prev.map((ses) => {
        if (ses.id !== sessionId) {
          if (paperId !== null) {
            return {
              ...ses,
              slots: ses.slots.map((sl) =>
                sl.paperId === paperId && sl.id !== slotId ? { ...sl, paperId: null } : sl
              ),
            };
          }
          return ses;
        }

        if (slotId) {
          return {
            ...ses,
            slots: ses.slots.map((sl) =>
              sl.id === slotId ? { ...sl, day, startTime, endTime, room, paperId, notes } : sl
            ),
          };
        } else {
          const newSlot: SessionSlot = {
            id: `slot-${Date.now()}`,
            day,
            startTime,
            endTime,
            room,
            paperId,
            notes,
          };
          return {
            ...ses,
            slots: [...ses.slots, newSlot],
          };
        }
      })
    );

    setSlotModalOpen(false);
    setEditingSlotInfo(null);
    showToast(`Time slot successfully saved.`);
  };

  const handleDeleteSlot = async (sessionId: string, slotId: string) => {
    const targetSession = trackSessions.find((s) => s.id === sessionId);
    const targetSlot = targetSession?.slots.find((sl) => sl.id === slotId);
    if (!USE_MOCK && targetSlot?.paperId != null) {
      try {
        await chairApi.assignPaperToSession(targetSlot.paperId, null);
        const refreshed = await chairApi.listSessions(conference);
        setTrackSessions(refreshed.map(mapSessionDtoToTrackSession));
        showToast(`✓ Paper #${targetSlot.paperId} removed from session.`);
      } catch (err) {
        showToast(`✕ Failed to remove paper from session: ${(err as Error).message}`);
      }
      return;
    }

    setTrackSessions((prev) =>
      prev.map((ses) =>
        ses.id === sessionId ? { ...ses, slots: ses.slots.filter((sl) => sl.id !== slotId) } : ses
      )
    );
    showToast(`Time slot deleted.`);
  };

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
      try {
        if (!sessionData.date || !sessionData.startTime || !sessionData.endTime) {
          showToast("✕ Please choose a valid date, start time, and end time.");
          return;
        }
        if (sessionData.endTime <= sessionData.startTime) {
          showToast("✕ End time must be after start time.");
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
          showToast("✕ Could not resolve venue for session.");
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
                title: sessionData.sessionTitle,
                sessionChair: sessionData.sessionChair,
                startTime,
                endTime,
                venueId: matchedVenue.venueId,
              })
            : await chairApi.createSession(conference, {
                title: sessionData.sessionTitle,
                sessionChair: sessionData.sessionChair,
                startTime,
                endTime,
                venueId: matchedVenue.venueId,
              });

        if (savedDto) {
          const mapped = {
            ...mapSessionDtoToTrackSession(savedDto),
            trackName: sessionData.trackName || mapSessionDtoToTrackSession(savedDto).trackName,
          };
          if (existing) {
            setTrackSessions((prev) => prev.map((s) => (s.id === existing.id ? mapped : s)));
            showToast("✓ Session updated in database.");
          } else {
            setTrackSessions((prev) => [...prev, mapped]);
            setSelectedSessionId(mapped.id);
            showToast("✓ New session saved to database.");
          }
        }
        setSessionEditModal(null);
      } catch (err) {
        showToast(`❌ Session rejected: ${(err as Error).message}`);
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
        )
      );
      showToast("Session updated successfully.");
    } else {
      const newSession: TrackSession = {
        id: "ses-" + Date.now(),
        trackName: sessionData.trackName,
        sessionTitle: sessionData.sessionTitle,
        sessionChair: sessionData.sessionChair || "Prof. Jennifer Widom",
        day: dayLabel,
        timeRange: timeRangeLabel,
        room: sessionData.room,
        slots: [],
      };
      setTrackSessions((prev) => [...prev, newSession]);
      setSelectedSessionId(newSession.id);
      showToast("New session created. You can now add presentation time slots.");
    }
    setSessionEditModal(null);
  };

  const handleAssignPaperToSlot = async (sessionId: string, slotId: string, paperId: number) => {
    const targetSession = trackSessions.find((s) => s.id === sessionId);
    if (!USE_MOCK && targetSession?.backendSessionId != null) {
      try {
        const res = await chairApi.assignPaperToSession(paperId, targetSession.backendSessionId);
        const refreshed = await chairApi.listSessions(conference);
        setTrackSessions(refreshed.map(mapSessionDtoToTrackSession));
        setAssignPaperModal(null);
        if (res.warnings.length > 0) {
          const warnText = res.warnings
            .map((w) => `${w.authorName} also presents in "${w.conflictingSessionTitle}"`)
            .join("; ");
          showToast(`⚠️ Paper #${paperId} assigned, but parallel author conflict detected: ${warnText}`);
        } else {
          showToast(`✓ Paper #${paperId} assigned to session in database.`);
        }
      } catch (err) {
        showToast(`❌ Failed to assign paper: ${(err as Error).message}`);
      }
      return;
    }

    setTrackSessions((prev) =>
      prev.map((ses) => ({
        ...ses,
        slots: ses.slots.map((sl) => {
          if (sl.paperId === paperId) {
            return { ...sl, paperId: null };
          }
          if (ses.id === sessionId && sl.id === slotId) {
            return { ...sl, paperId };
          }
          return sl;
        }),
      }))
    );
    setAssignPaperModal(null);
    showToast(`Paper #${paperId} assigned to time slot.`);
  };

  const handleUnassignPaper = async (sessionId: string, slotId: string) => {
    const targetSession = trackSessions.find((s) => s.id === sessionId);
    const targetSlot = targetSession?.slots.find((sl) => sl.id === slotId);
    if (!USE_MOCK && targetSlot?.paperId != null) {
      try {
        await chairApi.assignPaperToSession(targetSlot.paperId, null);
        const refreshed = await chairApi.listSessions(conference);
        setTrackSessions(refreshed.map(mapSessionDtoToTrackSession));
        showToast(`✓ Paper #${targetSlot.paperId} unassigned from session.`);
      } catch (err) {
        showToast(`✕ Failed to unassign paper: ${(err as Error).message}`);
      }
      return;
    }

    setTrackSessions((prev) =>
      prev.map((ses) =>
        ses.id === sessionId
          ? {
              ...ses,
              slots: ses.slots.map((sl) => (sl.id === slotId ? { ...sl, paperId: null } : sl)),
            }
          : ses
      )
    );
    showToast(`Paper unassigned from time slot.`);
  };

  const handleAutoAllocate = async () => {
    const unscheduled = acceptedPapers.filter((p) => getPaperScheduleInfo(p.id) === null);
    if (unscheduled.length === 0) {
      showToast(`All accepted papers are already scheduled!`);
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
            const res = await chairApi.assignPaperToSession(paper.id, targetSession.backendSessionId);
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
            ? `⚠️ Auto-allocated ${allocatedCount} papers with parallel author warnings: ${warnings.join("; ")}`
            : `✓ Auto-allocated ${allocatedCount} accepted papers into sessions in database.`,
        );
      } else {
        showToast(`No conference sessions available. Create a session first.`);
      }
      return;
    }

    let allocatedCount = 0;
    const updatedSessions = [...trackSessions];

    for (const paper of unscheduled) {
      let targetSession = updatedSessions.find((s) => s.trackName === paper.track);
      let openSlot = targetSession?.slots.find((sl) => sl.paperId === null);

      if (!openSlot) {
        for (const s of updatedSessions) {
          openSlot = s.slots.find((sl) => sl.paperId === null);
          if (openSlot) {
            targetSession = s;
            break;
          }
        }
      }

      if (openSlot) {
        openSlot.paperId = paper.id;
        allocatedCount++;
      }
    }

    if (allocatedCount > 0) {
      setTrackSessions(updatedSessions);
      showToast(`✓ Auto-allocated ${allocatedCount} accepted papers into available time slots.`);
    } else {
      showToast(
        `No empty time slots available. Open a session and click "+ Add Time Slot" to create more slots.`
      );
    }
  };

  // Filtered track sessions for overview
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
        (s.day && s.day.toLowerCase().includes(q)) || (s.timeRange && s.timeRange.toLowerCase().includes(q))
      );
    }
    return true;
  });

  // Active session when viewing details
  const activeSession = selectedSessionId
    ? trackSessions.find((s) => s.id === selectedSessionId) || null
    : null;

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="p-4 rounded-xl border border-[#fcd386]/40 bg-[#fcd386]/10 text-xs text-[#fcd386] flex items-center justify-between shadow-lg backdrop-blur-sm animate-fadeIn">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm">ℹ</span>
            <span>{toastMsg}</span>
          </div>
          <button
            onClick={() => setToastMsg(null)}
            className="cursor-pointer font-bold ml-4 hover:opacity-80 text-sm"
          >
            ✕
          </button>
        </div>
      )}

      {/* Constraint Warnings (CS 353 PDF: 2.e.i: Room Overlaps & Parallel Presenting Author Conflicts) */}
      {(roomOverlaps.length > 0 || authorParallelConflicts.length > 0) && (
        <div className="space-y-3">
          {roomOverlaps.map((conflict, idx) => (
            <div
              key={`room-${idx}`}
              className="p-4 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs text-rose-300 flex items-start gap-3 shadow-lg"
            >
              <span className="text-base shrink-0">⚠</span>
              <div className="space-y-0.5">
                <span className="font-semibold block text-rose-200">
                  Room Schedule Conflict Detected:
                </span>
                <span className="leading-relaxed">{conflict}</span>
              </div>
            </div>
          ))}

          {authorParallelConflicts.map((conflict, idx) => (
            <div
              key={`author-${idx}`}
              className="p-4 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs text-amber-300 flex items-start gap-3 shadow-lg"
            >
              <span className="text-base shrink-0">⚠</span>
              <div className="space-y-0.5">
                <span className="font-semibold block text-amber-200">
                  Presenting Author Parallel Session Warning (FR-10):
                </span>
                <span className="leading-relaxed">{conflict}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Program Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="text-[11px] uppercase tracking-widest text-[#86868b]">Conference Sessions</div>
          <div className="text-3xl font-light mt-1.5 tracking-tight text-[#f2e7d5]">{trackSessions.length}</div>
          <div className="text-xs text-[#86868b] mt-1">Configured track sessions</div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="text-[11px] uppercase tracking-widest text-[#86868b]">Total Time Slots</div>
          <div className="text-3xl font-light mt-1.5 tracking-tight text-[#f2e7d5]">{totalSlotsCount}</div>
          <div className="text-xs text-[#86868b] mt-1">
            {totalSlotsCount - scheduledPapersCount} open slots available
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="text-[11px] uppercase tracking-widest text-[#86868b]">Scheduled Papers</div>
          <div className="text-3xl font-light mt-1.5 tracking-tight text-[#fcd386]">{scheduledPapersCount}</div>
          <div className="text-xs text-[#86868b] mt-1">
            {acceptedPapers.length > 0
              ? `${Math.round((scheduledPapersCount / acceptedPapers.length) * 100)}% of accepted papers`
              : "0%"}
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="text-[11px] uppercase tracking-widest text-[#86868b]">Unscheduled Papers</div>
          <div className="text-3xl font-light mt-1.5 tracking-tight text-[#f2e7d5]">{unscheduledPapersCount}</div>
          <div className="text-xs text-[#86868b] mt-1">
            {unscheduledPapersCount > 0 ? "Awaiting time slot allocation" : "All papers allocated"}
          </div>
        </div>
      </div>

      {activeSession ? (
        /* ========================================================================= */
        /* SESSION DETAILS VIEW (Appears when clicking a relevant session)           */
        /* ========================================================================= */
        <div className="space-y-6 animate-fadeIn">
          {/* Breadcrumb & Session Header Card */}
          <div className="p-5 rounded-2xl border border-white/10 bg-white/[0.02] space-y-4">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setSelectedSessionId(null)}
                className="flex items-center gap-2 text-xs font-medium text-[#86868b] hover:text-[#f2e7d5] px-3 py-1.5 rounded-lg border border-white/10 hover:bg-white/5 transition cursor-pointer"
              >
                ← Back to All Sessions
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const parsedRange = parseTimeRangeToIso(activeSession.day, activeSession.timeRange);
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
                  className="px-3 py-1.5 rounded-lg border border-white/10 text-xs text-[#86868b] hover:text-[#f2e7d5] hover:bg-white/5 transition cursor-pointer"
                >
                  ✎ Edit Session Info
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenAddSlot(activeSession.id)}
                  className="px-4 py-1.5 rounded-lg bg-[#fcd386] text-[#1d1d1f] text-xs font-semibold hover:opacity-90 transition cursor-pointer shadow-sm flex items-center gap-1.5"
                >
                  <span className="text-sm font-bold leading-none">+</span>
                  <span>Add Time Slot</span>
                </button>
              </div>
            </div>

            <div className="border-t border-white/5 pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-[#fcd386]/20 text-[#fcd386] border border-[#fcd386]/30">
                    {activeSession.trackName}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-medium text-[#f2e7d5]">
                    {activeSession.sessionTitle}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs text-[#86868b]">
                  <span className="flex items-center gap-1.5 text-[#fcd386] font-medium">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span>{getSessionTiming(activeSession).day}</span>
                  </span>
                  <span>·</span>
                  <span className="flex items-center gap-1.5 text-[#f2e7d5]">
                    <svg className="w-3.5 h-3.5 text-[#86868b]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>{getSessionTiming(activeSession).time}</span>
                  </span>
                  <span>·</span>
                  <span>
                    📍 Location: <strong className="text-[#f2e7d5]">{activeSession.room}</strong>
                  </span>
                  <span>·</span>
                  <span>
                    👤 Session Chair: <strong className="text-[#fcd386]">{activeSession.sessionChair || "Prof. Jennifer Widom"}</strong>
                  </span>
                </div>
              </div>

              {/* Progress pill */}
              <div className="text-left sm:text-right shrink-0">
                <span className="text-xs text-[#86868b] block mb-1">
                  {activeSession.slots.filter((sl) => sl.paperId !== null).length} of{" "}
                  {activeSession.slots.length} Slots Scheduled
                </span>
                <div className="w-36 h-2 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#fcd386] rounded-full transition-all"
                    style={{
                      width: `${
                        activeSession.slots.length > 0
                          ? (activeSession.slots.filter((sl) => sl.paperId !== null).length /
                              activeSession.slots.length) *
                            100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Dual Panel inside Session: Presentation Slots (Left) & Track Accepted Papers (Right) */}
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* LEFT 7 COLUMNS: Presentation Time Slots for this Session */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-[#f2e7d5]">
                    Presentation Time Slots ({activeSession.slots.length})
                  </h3>
                  <p className="text-xs text-[#86868b]">
                    Manage presentation timings and assigned papers for this session.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenAddSlot(activeSession.id)}
                  className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-xs text-[#fcd386] transition cursor-pointer font-medium"
                >
                  + Add Time Slot
                </button>
              </div>

              <div className="space-y-3">
                {activeSession.slots.map((slot) => {
                  const paper =
                    slot.paperId !== null ? papers.find((p) => p.id === slot.paperId) : null;
                  const isTrackMatch = paper && paper.track === activeSession.trackName;

                  return (
                    <div
                      key={slot.id}
                      className={`p-4 rounded-xl border transition ${
                        paper
                          ? "bg-white/[0.03] border-white/15"
                          : "bg-white/[0.01] border-dashed border-white/15 hover:border-white/25"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        {/* Time & Location Badge */}
                        <div className="sm:w-36 shrink-0 space-y-1">
                          <div className="text-xs font-semibold text-[#fcd386]">
                            {slot.startTime} – {slot.endTime}
                          </div>
                          <div className="text-[11px] text-[#86868b]">{slot.day}</div>
                          <div className="text-[10px] text-[#86868b] truncate" title={slot.room}>
                            📍 {slot.room}
                          </div>
                        </div>

                        {/* Slot Content */}
                        <div className="flex-1 min-w-0">
                          {paper ? (
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#fcd386]/20 text-[#fcd386] font-semibold">
                                  Paper #{paper.id}
                                </span>
                                <span className="text-xs font-semibold text-[#f2e7d5]">
                                  {paper.title}
                                </span>
                                {isTrackMatch ? (
                                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-300">
                                    Track Match
                                  </span>
                                ) : (
                                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-300">
                                    Cross-Track
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[#86868b]">
                                Authors: {paper.authors} · Score: {paper.avgScore}/{Number(paper.avgScore) > 5 ? 10 : 5}
                              </div>
                              {slot.notes && (
                                <div className="text-[10px] text-[#86868b] italic">
                                  Note: {slot.notes}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="py-1">
                              <span className="text-xs text-[#86868b] italic">
                                Open Presentation Time Slot (No paper assigned)
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Slot Actions */}
                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-start">
                          {paper ? (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setAssignPaperModal({
                                    sessionId: activeSession.id,
                                    slotId: slot.id,
                                    slotDay: slot.day,
                                    slotTime: `${slot.startTime} – ${slot.endTime}`,
                                    slotRoom: slot.room,
                                    trackName: activeSession.trackName,
                                  })
                                }
                                className="px-2 py-1 text-xs rounded border border-white/10 text-[#86868b] hover:text-[#f2e7d5] transition cursor-pointer"
                              >
                                Change
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUnassignPaper(activeSession.id, slot.id)}
                                className="px-2 py-1 text-xs rounded border border-rose-500/20 text-rose-300 hover:bg-rose-500/10 transition cursor-pointer"
                              >
                                Unassign
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setAssignPaperModal({
                                  sessionId: activeSession.id,
                                  slotId: slot.id,
                                  slotDay: slot.day,
                                  slotTime: `${slot.startTime} – ${slot.endTime}`,
                                  slotRoom: slot.room,
                                  trackName: activeSession.trackName,
                                })
                              }
                              className="px-2.5 py-1 text-xs rounded-lg bg-[#fcd386] text-[#1d1d1f] font-semibold hover:opacity-90 transition cursor-pointer"
                            >
                              + Assign Paper
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleOpenEditSlot(activeSession.id, slot)}
                            className="text-xs text-[#86868b] hover:text-white px-1.5 py-1 rounded hover:bg-white/5 cursor-pointer"
                            title="Edit Timing"
                          >
                            ✎
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSlot(activeSession.id, slot.id)}
                            className="text-xs text-[#86868b] hover:text-rose-400 px-1.5 py-1 rounded hover:bg-white/5 cursor-pointer"
                            title="Delete Slot"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {activeSession.slots.length === 0 && (
                  <div className="p-8 rounded-2xl border border-dashed border-white/10 text-center space-y-3">
                    <p className="text-xs text-[#86868b]">
                      No time slots have been created for this session yet.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleOpenAddSlot(activeSession.id)}
                      className="px-4 py-2 rounded-xl bg-[#fcd386] text-[#1d1d1f] text-xs font-semibold hover:opacity-90 transition cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <span>+</span>
                      <span>Add Time Slot</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT 5 COLUMNS: Available Accepted Papers for this Track */}
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-[#f2e7d5]">
                    Accepted Papers ({activeSession.trackName})
                  </h3>
                  <p className="text-xs text-[#86868b]">
                    Papers ready for scheduling in this track session.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 divide-y divide-white/5 max-h-[560px] overflow-y-auto space-y-2">
                {acceptedPapers
                  .filter((p) => p.track === activeSession.trackName)
                  .map((p) => {
                    const sched = getPaperScheduleInfo(p.id);
                    const isHere = sched && sched.session.id === activeSession.id;

                    return (
                      <div key={p.id} className="pt-2.5 pb-2 first:pt-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-mono text-[#fcd386]">#{p.id}</span>
                              <span className="text-xs font-medium text-[#f2e7d5] truncate">
                                {p.title}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#86868b] mt-0.5 truncate">
                              {p.authors}
                            </div>
                          </div>
                          <span className="text-xs font-semibold text-[#fcd386]">
                            {p.avgScore}/{Number(p.avgScore) > 5 ? 10 : 5}
                          </span>
                        </div>

                        <div className="mt-2 flex items-center justify-between text-xs">
                          {isHere ? (
                            <span className="text-[10px] font-medium text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-500/30">
                              ✓ Scheduled in this session ({sched.slot.startTime})
                            </span>
                          ) : sched ? (
                            <span className="text-[10px] text-[#86868b] bg-white/5 px-2 py-0.5 rounded">
                              Scheduled in {sched.session.trackName}
                            </span>
                          ) : (
                            <span className="text-[10px] text-amber-300 font-medium bg-amber-500/15 px-2 py-0.5 rounded border border-amber-500/30">
                              ⏳ Awaiting Slot
                            </span>
                          )}

                          {!isHere && (
                            <button
                              type="button"
                              onClick={() => {
                                const openSlot = activeSession.slots.find((sl) => sl.paperId === null);
                                if (openSlot) {
                                  handleAssignPaperToSlot(activeSession.id, openSlot.id, p.id);
                                } else {
                                  handleOpenAddSlot(activeSession.id);
                                }
                              }}
                              className="px-2 py-0.5 text-[11px] font-medium rounded text-[#fcd386] hover:underline cursor-pointer"
                            >
                              Assign here →
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}

                {acceptedPapers.filter((p) => p.track === activeSession.trackName).length === 0 && (
                  <div className="py-6 text-center text-xs text-[#86868b]">
                    No accepted papers found specifically for the "{activeSession.trackName}" track.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ========================================================================= */
        /* SESSIONS OVERVIEW (Displays ONLY the sessions cleanly!)                    */
        /* ========================================================================= */
        <div className="space-y-5 animate-fadeIn">
          {/* Action Header Card */}
          <div className="p-5 rounded-2xl border border-white/10 bg-white/[0.02] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-medium text-[#f2e7d5] flex items-center gap-2.5">
                <span>Conference Program Sessions</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-[#fcd386]/20 text-[#fcd386] border border-[#fcd386]/30">
                  {conference}
                </span>
              </h2>
              <p className="text-xs text-[#86868b] mt-1">
                Select any session below to view its details, configure presentation time slots, and schedule accepted papers.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
              <button
                type="button"
                onClick={handleAutoAllocate}
                className="px-3.5 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-[#f2e7d5] text-xs font-medium cursor-pointer transition flex items-center gap-1.5"
                title="Automatically allocate unscheduled accepted papers into open slots matching their track"
              >
                <span>⚡</span>
                <span>Auto-Allocate Papers</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const defaultDate = trackSessions[0]?.day
                    ? dayToIsoDate(trackSessions[0].day)
                    : "2027-06-21";
                  setSessionEditModal({
                    isNew: true,
                    trackName: "Storage Systems",
                    sessionTitle: "New Conference Session",
                    date: defaultDate,
                    startTime: "09:30",
                    endTime: "12:00",
                    room: venues[0]?.roomName || "Hall A (Grand Ballroom)",
                  });
                }}
                className="px-4 py-2 rounded-xl bg-[#fcd386] text-[#1d1d1f] text-xs font-semibold hover:opacity-90 transition cursor-pointer shadow-sm flex items-center gap-1.5"
              >
                <span className="text-sm font-bold leading-none">+</span>
                <span>New Session</span>
              </button>
            </div>
          </div>

          {/* Search & Track Filter Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs w-full sm:w-auto">
              {["All Tracks", ...Array.from(new Set(trackSessions.map((s) => s.trackName)))].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSelectedTrackFilter(t)}
                  className={`px-3 py-1.5 rounded-xl text-xs transition cursor-pointer shrink-0 font-medium ${
                    selectedTrackFilter === t
                      ? "bg-[#fcd386] text-[#1d1d1f] font-semibold shadow-sm"
                      : "bg-white/[0.04] text-[#86868b] hover:text-white hover:bg-white/[0.08]"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <input
              type="text"
              placeholder="Search sessions by title, room, date..."
              value={sessionSearchQuery}
              onChange={(e) => setSessionSearchQuery(e.target.value)}
              className="w-full sm:w-64 bg-[#18181a] border border-white/10 rounded-xl px-3.5 py-1.5 text-xs text-[#f2e7d5] placeholder-[#86868b] focus:outline-none focus:border-[#fcd386] transition"
            />
          </div>

          {/* SESSIONS HORIZONTAL LIST (Stacked rectangles with visible dates, times, and slot progress) */}
          <div className="space-y-3.5">
            {filteredTrackSessions.map((session) => {
              const assignedCount = session.slots.filter((sl) => sl.paperId !== null).length;
              const isFull = session.slots.length > 0 && assignedCount === session.slots.length;
              const hasSlots = session.slots.length > 0;
              const openSlotsCount = session.slots.length - assignedCount;
              const timing = getSessionTiming(session);

              return (
                <div
                  key={session.id}
                  onClick={() => setSelectedSessionId(session.id)}
                  className="group rounded-2xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.05] hover:border-[#fcd386]/60 p-5 transition-all duration-200 cursor-pointer shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5"
                >
                  {/* Left: Date & Time Badge + Session Identity */}
                  <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
                    {/* Prominent Date & Time Badge */}
                    <div className="shrink-0 flex flex-col items-center justify-center px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 group-hover:border-[#fcd386]/35 group-hover:bg-[#fcd386]/5 transition min-w-[140px] text-center">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#fcd386] tracking-wide uppercase">
                        <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span className="truncate">{timing.day}</span>
                      </div>
                      <div className="text-xs font-semibold text-[#f2e7d5] mt-1.5 flex items-center gap-1.5">
                        <svg className="w-3.5 h-3.5 text-[#86868b] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>{timing.time}</span>
                      </div>
                    </div>

                    {/* Track, Location, and Session Title */}
                    <div className="min-w-0 space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#fcd386]/15 text-[#fcd386] border border-[#fcd386]/30">
                          {session.trackName}
                        </span>
                        <span className="text-xs text-[#86868b] flex items-center gap-1">
                          <span>📍</span>
                          <span className="text-[#f2e7d5] font-medium">{session.room}</span>
                        </span>
                        {isFull ? (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-medium">
                            ✓ All Slots Scheduled
                          </span>
                        ) : (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-white/5 text-[#86868b] border border-white/10">
                            {openSlotsCount} Open Slot{openSlotsCount !== 1 ? "s" : ""}
                          </span>
                        )}
                      </div>

                      <h3 className="text-base sm:text-lg font-medium text-[#f2e7d5] group-hover:text-[#fcd386] transition truncate">
                        {session.sessionTitle}
                      </h3>

                      <div className="text-xs text-[#86868b] flex items-center gap-2 flex-wrap">
                        <span>{session.slots.length} Presentation Slot{session.slots.length !== 1 ? "s" : ""}</span>
                        <span>•</span>
                        <span>{assignedCount} Paper{assignedCount !== 1 ? "s" : ""} Assigned</span>
                        {openSlotsCount > 0 && (
                          <>
                            <span>•</span>
                            <span className="text-[#fcd386] font-medium">{openSlotsCount} unassigned</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Slots Utilization Bar & Navigation Action */}
                  <div className="shrink-0 flex items-center gap-5 border-t md:border-t-0 md:border-l border-white/10 pt-3 md:pt-0 md:pl-6 min-w-[210px]">
                    <div className="flex-1 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#86868b]">Time Slots</span>
                        <span className="font-semibold text-[#f2e7d5]">
                          {assignedCount} / {session.slots.length} Filled
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#fcd386] rounded-full transition-all"
                          style={{
                            width: (hasSlots ? (assignedCount / session.slots.length) * 100 : 0) + "%",
                          }}
                        />
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-1.5 text-xs text-[#fcd386] font-medium group-hover:translate-x-1 transition-transform">
                      <span className="hidden sm:inline">Details</span>
                      <span className="text-sm">→</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredTrackSessions.length === 0 && (
            <div className="p-12 text-center rounded-2xl border border-white/10 bg-white/[0.01] space-y-3">
              <p className="text-sm text-[#86868b]">No conference sessions match your active filter.</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedTrackFilter("All Tracks");
                  setSessionSearchQuery("");
                }}
                className="px-4 py-2 rounded-xl bg-white/10 text-xs text-[#f2e7d5] hover:bg-white/20 transition cursor-pointer"
              >
                Clear Filter & Reset Search
              </button>
            </div>
          )}
        </div>
      )}

      {/* MODAL: Add Time Slot (Single, unified action for adding presentation slots) */}
      {slotModalOpen && editingSlotInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="relative w-full max-w-[520px] rounded-2xl border border-white/15 bg-[#1e1e1f] p-6 text-[#86868b] shadow-2xl space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h4 className="text-base font-semibold text-[#f2e7d5]">
                {editingSlotInfo.slotId ? "Edit Time Slot" : "Add Time Slot"}
              </h4>
              <button
                onClick={() => setSlotModalOpen(false)}
                className="text-lg text-[#86868b] hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              {/* Target Session */}
              <div>
                <label className="text-[#f2e7d5] font-medium block mb-1">Target Session:</label>
                <select
                  value={editingSlotInfo.sessionId}
                  onChange={(e) => setEditingSlotInfo({ ...editingSlotInfo, sessionId: e.target.value })}
                  className="w-full bg-[#18181a] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#f2e7d5] focus:outline-none focus:border-[#fcd386]"
                >
                  {trackSessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.sessionTitle} ({s.trackName})
                    </option>
                  ))}
                </select>
              </div>

              {/* Day Selection */}
              <div>
                <label className="text-[#f2e7d5] font-medium block mb-1">Conference Day:</label>
                <select
                  value={editingSlotInfo.day}
                  onChange={(e) => setEditingSlotInfo({ ...editingSlotInfo, day: e.target.value })}
                  className="w-full bg-[#18181a] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#f2e7d5] focus:outline-none focus:border-[#fcd386]"
                >
                  <option value="Day 1 (June 21)">Day 1 (June 21)</option>
                  <option value="Day 2 (June 22)">Day 2 (June 22)</option>
                  <option value="Day 3 (June 23)">Day 3 (June 23)</option>
                  <option value="Day 4 (June 24)">Day 4 (June 24)</option>
                </select>
              </div>

              {/* Start & End Times */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[#f2e7d5] font-medium block mb-1">Start Time (24h):</label>
                  <input
                    type="time"
                    value={editingSlotInfo.startTime}
                    onChange={(e) => setEditingSlotInfo({ ...editingSlotInfo, startTime: e.target.value })}
                    className="w-full bg-[#18181a] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#f2e7d5] focus:outline-none focus:border-[#fcd386]"
                  />
                </div>
                <div>
                  <label className="text-[#f2e7d5] font-medium block mb-1">End Time (24h):</label>
                  <input
                    type="time"
                    value={editingSlotInfo.endTime}
                    onChange={(e) => setEditingSlotInfo({ ...editingSlotInfo, endTime: e.target.value })}
                    className="w-full bg-[#18181a] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#f2e7d5] focus:outline-none focus:border-[#fcd386]"
                  />
                </div>
              </div>

              {/* Room Location */}
              <div>
                <label className="text-[#f2e7d5] font-medium block mb-1">Room / Hall Location:</label>
                <input
                  type="text"
                  value={editingSlotInfo.room}
                  onChange={(e) => setEditingSlotInfo({ ...editingSlotInfo, room: e.target.value })}
                  className="w-full bg-[#18181a] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#f2e7d5] focus:outline-none focus:border-[#fcd386]"
                  placeholder="e.g. Hall A (Grand Ballroom)"
                />
              </div>

              {/* Optional Paper Assignment */}
              <div>
                <label className="text-[#f2e7d5] font-medium block mb-1">Assign Accepted Paper (Optional):</label>
                <select
                  value={editingSlotInfo.paperId === null ? "" : editingSlotInfo.paperId}
                  onChange={(e) =>
                    setEditingSlotInfo({
                      ...editingSlotInfo,
                      paperId: e.target.value === "" ? null : Number(e.target.value),
                    })
                  }
                  className="w-full bg-[#18181a] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#f2e7d5] focus:outline-none focus:border-[#fcd386]"
                >
                  <option value="">-- Leave as Open Slot --</option>
                  {acceptedPapers.map((p) => {
                    const sched = getPaperScheduleInfo(p.id);
                    const isCurrent = editingSlotInfo.paperId === p.id;
                    return (
                      <option key={p.id} value={p.id}>
                        Paper #{p.id}: {p.title} ({p.track}){" "}
                        {isCurrent ? "✓ Currently Assigned" : sched ? "· Scheduled elsewhere" : "★ Ready to Assign"}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Slot Notes */}
              <div>
                <label className="text-[#f2e7d5] font-medium block mb-1">Presentation Notes:</label>
                <input
                  type="text"
                  value={editingSlotInfo.notes}
                  onChange={(e) => setEditingSlotInfo({ ...editingSlotInfo, notes: e.target.value })}
                  className="w-full bg-[#18181a] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#f2e7d5] focus:outline-none focus:border-[#fcd386]"
                  placeholder="e.g. Oral presentation (20 min) + Q&A (10 min)"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSlotModalOpen(false)}
                className="px-4 py-2 text-xs rounded-xl border border-white/15 text-[#f2e7d5] hover:bg-white/5 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveSlot}
                className="px-4 py-2 text-xs rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold hover:opacity-90 cursor-pointer"
              >
                Save Time Slot
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Assign Accepted Paper into Slot */}
      {assignPaperModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="relative w-full max-w-[560px] rounded-2xl border border-white/15 bg-[#1e1e1f] p-6 text-[#86868b] shadow-2xl space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h4 className="text-base font-semibold text-[#f2e7d5]">Assign Accepted Paper to Slot</h4>
                <p className="text-xs text-[#86868b] mt-0.5">
                  {assignPaperModal.trackName} · {assignPaperModal.slotDay} · {assignPaperModal.slotTime} (
                  {assignPaperModal.slotRoom})
                </p>
              </div>
              <button
                onClick={() => setAssignPaperModal(null)}
                className="text-lg text-[#86868b] hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
              <div className="text-xs text-[#86868b] mb-1">
                Select an accepted paper to schedule into this time slot:
              </div>

              {acceptedPapers.map((p) => {
                const sched = getPaperScheduleInfo(p.id);
                const isTrackMatch = p.track === assignPaperModal.trackName;

                return (
                  <div
                    key={p.id}
                    onClick={() =>
                      handleAssignPaperToSlot(
                        assignPaperModal.sessionId,
                        assignPaperModal.slotId,
                        p.id
                      )
                    }
                    className="p-3 rounded-xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.06] hover:border-[#fcd386]/40 transition cursor-pointer flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono text-[#fcd386] font-semibold">
                          #{p.id}
                        </span>
                        <span className="text-xs font-semibold text-[#f2e7d5] truncate">
                          {p.title}
                        </span>
                        {isTrackMatch && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-medium">
                            ★ Track Match
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#86868b] mt-0.5">
                        {p.track} · {p.authors}
                      </div>
                      {sched && (
                        <div className="text-[10px] text-amber-300/80 mt-1">
                          Note: Currently in {sched.session.trackName} ({sched.slot.day}) - will be moved here.
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      className="px-3 py-1.5 rounded-lg bg-[#fcd386] text-[#1d1d1f] text-xs font-semibold hover:opacity-90 shrink-0"
                    >
                      Assign →
                    </button>
                  </div>
                );
              })}

              {acceptedPapers.length === 0 && (
                <div className="py-6 text-center text-xs text-[#86868b]">
                  No accepted papers available. Accept papers in Acceptance Decisions first.
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-white/10 flex justify-end">
              <button
                onClick={() => setAssignPaperModal(null)}
                className="px-4 py-1.5 text-xs rounded-xl border border-white/15 text-[#f2e7d5] hover:bg-white/5 cursor-pointer"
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
          <div className="relative w-full max-w-[500px] rounded-2xl border border-white/15 bg-[#1e1e1f] p-6 text-[#86868b] shadow-2xl space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h4 className="text-base font-semibold text-[#f2e7d5]">
                {sessionEditModal.isNew ? "Create New Conference Session" : "Edit Session Details"}
              </h4>
              <button
                type="button"
                onClick={() => setSessionEditModal(null)}
                className="text-lg text-[#86868b] hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="text-[#f2e7d5] font-medium block mb-1">Session Title:</label>
                <input
                  type="text"
                  value={sessionEditModal.sessionTitle}
                  onChange={(e) =>
                    setSessionEditModal({ ...sessionEditModal, sessionTitle: e.target.value })
                  }
                  className="w-full bg-[#18181a] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#f2e7d5] focus:outline-none focus:border-[#fcd386]"
                  placeholder="e.g. Session 1: Core Database Engines"
                />
              </div>

              <div>
                <label className="text-[#f2e7d5] font-medium block mb-1">Track Name:</label>
                <input
                  type="text"
                  value={sessionEditModal.trackName}
                  onChange={(e) =>
                    setSessionEditModal({ ...sessionEditModal, trackName: e.target.value })
                  }
                  className="w-full bg-[#18181a] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#f2e7d5] focus:outline-none focus:border-[#fcd386]"
                  placeholder="e.g. Databases, AI & ML, Distributed Systems"
                />
              </div>

              <div>
                <label className="text-[#f2e7d5] font-medium block mb-1">Session Chair (Faculty / Reviewer):</label>
                <input
                  type="text"
                  value={sessionEditModal.sessionChair || ""}
                  onChange={(e) =>
                    setSessionEditModal({ ...sessionEditModal, sessionChair: e.target.value })
                  }
                  className="w-full bg-[#18181a] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#f2e7d5] focus:outline-none focus:border-[#fcd386]"
                  placeholder="e.g. Prof. Jennifer Widom (Stanford University)"
                />
              </div>

              <div>
                <label className="text-[#f2e7d5] font-medium block mb-1">Room / Hall Location:</label>
                <input
                  type="text"
                  list="session-venue-options"
                  value={sessionEditModal.room}
                  onChange={(e) =>
                    setSessionEditModal({ ...sessionEditModal, room: e.target.value })
                  }
                  className="w-full bg-[#18181a] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#f2e7d5] focus:outline-none focus:border-[#fcd386]"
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
                  <label className="text-[#f2e7d5] font-medium block mb-1">Session Date:</label>
                  <input
                    type="date"
                    value={sessionEditModal.date}
                    onChange={(e) =>
                      setSessionEditModal({ ...sessionEditModal, date: e.target.value })
                    }
                    className="w-full bg-[#18181a] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#f2e7d5] focus:outline-none focus:border-[#fcd386] [color-scheme:dark]"
                  />
                </div>
                <div>
                  <label className="text-[#f2e7d5] font-medium block mb-1">Start Time:</label>
                  <input
                    type="time"
                    value={sessionEditModal.startTime}
                    onChange={(e) =>
                      setSessionEditModal({ ...sessionEditModal, startTime: e.target.value })
                    }
                    className="w-full bg-[#18181a] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#f2e7d5] focus:outline-none focus:border-[#fcd386] [color-scheme:dark]"
                  />
                </div>
                <div>
                  <label className="text-[#f2e7d5] font-medium block mb-1">End Time:</label>
                  <input
                    type="time"
                    value={sessionEditModal.endTime}
                    onChange={(e) =>
                      setSessionEditModal({ ...sessionEditModal, endTime: e.target.value })
                    }
                    className="w-full bg-[#18181a] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#f2e7d5] focus:outline-none focus:border-[#fcd386] [color-scheme:dark]"
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSessionEditModal(null)}
                className="px-4 py-2 text-xs rounded-xl border border-white/15 text-[#f2e7d5] hover:bg-white/5 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSaveSession(sessionEditModal)}
                className="px-4 py-2 text-xs rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold hover:opacity-90 cursor-pointer"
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
