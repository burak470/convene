import { useState } from "react";

export interface ConferenceCalendarEvent {
  acronym: string;
  name: string;
  city: string;
  country: string;
  dates: string;
  color: string;
  border: string;
  bg: string;
  text: string;
  ranges: { month: number; days: number[] }[];
}

export const chairCalendarEvents: ConferenceCalendarEvent[] = [
  {
    acronym: "ICDE 2026",
    name: "IEEE International Conference on Data Engineering",
    city: "Helsinki",
    country: "Finland",
    dates: "May 18–22, 2026",
    color: "#34d399",
    border: "border-emerald-500/50",
    bg: "bg-emerald-500/20",
    text: "text-emerald-300",
    ranges: [{ month: 4, days: [18, 19, 20, 21, 22] }],
  },
  {
    acronym: "SIGMOD 2026",
    name: "ACM International Conference on Management of Data",
    city: "Ankara",
    country: "Türkiye",
    dates: "June 21–26, 2026",
    color: "#fcd386",
    border: "border-[#fcd386]",
    bg: "bg-[#fcd386]/20",
    text: "text-[#fcd386]",
    ranges: [{ month: 5, days: [21, 22, 23, 24, 25, 26] }],
  },
  {
    acronym: "VLDB 2026",
    name: "International Conference on Very Large Data Bases",
    city: "London",
    country: "United Kingdom",
    dates: "Aug 31–Sept 04, 2026",
    color: "#818cf8",
    border: "border-indigo-400/50",
    bg: "bg-indigo-500/20",
    text: "text-indigo-300",
    ranges: [
      { month: 7, days: [31] },
      { month: 8, days: [1, 2, 3, 4] },
    ],
  },
];

export const chairConferencesCatalog = [
  {
    acronym: "SIGMOD 2026",
    name: "ACM International Conference on Management of Data",
    dates: "June 21–26, 2026",
    city: "Ankara",
    country: "Türkiye",
    submissions: 184,
    tracks: 3,
    status: "Peer Review Active",
    statusColor: "text-[#fcd386]",
  },
  {
    acronym: "VLDB 2026",
    name: "International Conference on Very Large Data Bases",
    dates: "Aug 31–Sept 04, 2026",
    city: "London",
    country: "United Kingdom",
    submissions: 142,
    tracks: 3,
    status: "Reviewer Bidding Open",
    statusColor: "text-indigo-400",
  },
  {
    acronym: "ICDE 2026",
    name: "IEEE International Conference on Data Engineering",
    dates: "May 18–22, 2026",
    city: "Helsinki",
    country: "Finland",
    submissions: 96,
    tracks: 2,
    status: "Decisions Finalized",
    statusColor: "text-emerald-400",
  },
];

const monthNames = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const AestheticCalendar = ({
  onSelectConference,
}: {
  onSelectConference?: (conf: string) => void;
}) => {
  const [selectedMonth, setSelectedMonth] = useState<number>(5); // Default June 2026
  const year = 2026;

  const prevMonth = () => {
    setSelectedMonth((prev) => (prev > 0 ? prev - 1 : 11));
  };
  const nextMonth = () => {
    setSelectedMonth((prev) => (prev < 11 ? prev + 1 : 0));
  };

  const daysInMonth = new Date(year, selectedMonth + 1, 0).getDate();
  const firstDayOfWeek = (new Date(year, selectedMonth, 1).getDay() + 6) % 7;
  const daysInPrevMonth = new Date(year, selectedMonth, 0).getDate();

  const getEventForDay = (day: number) => {
    return chairCalendarEvents.find((evt) =>
      evt.ranges.some((r) => r.month === selectedMonth && r.days.includes(day))
    );
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-4">
      {/* Calendar Header with Navigation */}
      <div className="flex items-center justify-between border-b border-white/5 pb-3">
        <div>
          <span className="text-xs uppercase tracking-widest text-[#86868b] block mb-0.5">
            Academic Calendar · 2026
          </span>
          <h4 className="text-base font-semibold text-[#f2e7d5]">
            {monthNames[selectedMonth]} {year}
          </h4>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={prevMonth}
            className="w-7 h-7 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-[#f2e7d5] flex items-center justify-center text-xs transition cursor-pointer"
            title="Previous Month"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={nextMonth}
            className="w-7 h-7 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-[#f2e7d5] flex items-center justify-center text-xs transition cursor-pointer"
            title="Next Month"
          >
            ›
          </button>
        </div>
      </div>

      {/* Quick Month Jump Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px]">
        {[
          { m: 4, label: "May (ICDE)" },
          { m: 5, label: "Jun (SIGMOD)" },
          { m: 7, label: "Aug (VLDB)" },
          { m: 8, label: "Sep (VLDB)" },
        ].map((item) => (
          <button
            key={item.m}
            type="button"
            onClick={() => setSelectedMonth(item.m)}
            className={`px-2.5 py-1 rounded-lg border transition whitespace-nowrap cursor-pointer ${
              selectedMonth === item.m
                ? "bg-[#fcd386] text-[#1d1d1f] font-semibold border-[#fcd386]"
                : "border-white/10 bg-white/[0.02] text-[#86868b] hover:text-[#f2e7d5]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Weekday Names Header */}
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase tracking-wider text-[#86868b]/70 py-1 border-y border-white/5">
        <span>Mo</span>
        <span>Tu</span>
        <span>We</span>
        <span>Th</span>
        <span>Fr</span>
        <span>Sa</span>
        <span>Su</span>
      </div>

      {/* Day Cells Grid */}
      <div className="grid grid-cols-7 gap-1">
        {/* Leading blanks from previous month */}
        {Array.from({ length: firstDayOfWeek }).map((_, i) => {
          const prevDay = daysInPrevMonth - firstDayOfWeek + i + 1;
          return (
            <div
              key={`prev-${i}`}
              className="h-8 flex items-center justify-center text-[11px] text-[#86868b]/20 select-none"
            >
              {prevDay}
            </div>
          );
        })}

        {/* Days of current month */}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const evt = getEventForDay(day);

          if (evt) {
            return (
              <button
                key={day}
                type="button"
                onClick={() => onSelectConference?.(evt.acronym)}
                title={`${evt.acronym} (${evt.city}) · Click to open`}
                className={`h-8 rounded-lg flex items-center justify-center text-[11px] font-bold border transition cursor-pointer relative shadow-sm ${evt.bg} ${evt.border} ${evt.text} hover:scale-105`}
              >
                {day}
                <span className="absolute bottom-1 w-1 h-1 rounded-full bg-current" />
              </button>
            );
          }

          return (
            <div
              key={day}
              className="h-8 rounded-lg flex items-center justify-center text-[11px] text-[#86868b] hover:text-[#f2e7d5] hover:bg-white/5 transition"
            >
              {day}
            </div>
          );
        })}
      </div>

      {/* Conference Schedule Highlights under Calendar */}
      <div className="pt-2 border-t border-white/5 space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#86868b]">
          Conference Timeline
        </div>
        <div className="space-y-1.5">
          {chairCalendarEvents.map((evt) => (
            <div
              key={evt.acronym}
              onClick={() => onSelectConference?.(evt.acronym)}
              className="p-2.5 rounded-xl border border-white/5 bg-white/[0.01] hover:bg-white/[0.04] transition flex items-center justify-between gap-2 text-xs cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: evt.color }}
                />
                <span className="font-semibold text-[#f2e7d5]">{evt.acronym}</span>
                <span className="text-[#86868b] text-[11px]">({evt.city})</span>
              </div>
              <span className="text-[11px] font-mono text-[#fcd386]">{evt.dates}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ChairGeneralDashboard = ({
  onGoToConference,
}: {
  onGoToConference: (confName: string) => void;
}) => {
  return (
    <div className="space-y-6">
      {/* Context Bar */}
      <div className="pb-2 border-b border-white/10 text-xs">
        <span className="text-[#86868b]">
          Overview of all academic conferences under your General Chair administration.
        </span>
      </div>

      {/* 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Minimal brief conferences list (7 cols) */}
        <div className="lg:col-span-7 space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#86868b] pb-1">
            My Administered Conferences
          </div>

          <div className="space-y-3">
            {chairConferencesCatalog.map((conf) => (
              <div
                key={conf.acronym}
                className="p-5 rounded-2xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.04] transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2 h-2 rounded-full bg-[#fcd386]" />
                    <h3 className="text-base font-semibold text-[#f2e7d5] tracking-tight">
                      {conf.acronym}
                    </h3>
                  </div>
                  <div className="text-xs text-[#86868b] line-clamp-1">{conf.name}</div>
                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#86868b] pt-1">
                    <span className="flex items-center gap-1 text-[#f2e7d5]">
                      📍 {conf.city}, {conf.country}
                    </span>
                    <span>·</span>
                    <span className="flex items-center gap-1 text-[#fcd386]">
                      🗓️ {conf.dates}
                    </span>
                    <span>·</span>
                    <span>{conf.submissions} Submissions</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onGoToConference(conf.acronym)}
                  className="px-4 py-2.5 rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold text-xs hover:opacity-90 transition cursor-pointer flex items-center justify-center gap-1.5 shrink-0 shadow-sm"
                >
                  <span>Go to Conference</span>
                  <span>→</span>
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Aesthetic Calendar (5 cols) */}
        <div className="lg:col-span-5">
          <AestheticCalendar onSelectConference={onGoToConference} />
        </div>
      </div>
    </div>
  );
};
