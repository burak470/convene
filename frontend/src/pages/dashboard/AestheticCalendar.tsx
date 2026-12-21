import { useState } from "react";

import { useConference, conferenceLabel } from "@/context/ConferenceContext";

function useCalendarEvents() {
  const { chairCatalog } = useConference();
  return chairCatalog.map(c => ({
    acronym: conferenceLabel(c), name: c.status, city: c.locationCity, country: c.locationCountry,
    dates: c.startDate + " – " + c.endDate, start: c.startDate, end: c.endDate,
    submissions: c.submissionCount, color: "var(--color-primary)",
    bg: "bg-primary/10", border: "border-primary/30", text: "text-primary",
  }));
}

const monthNames = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const AestheticCalendar = ({
  onSelectConference,
}: {
  onSelectConference?: (conf: string) => void;
}) => {
  const chairCalendarEvents = useCalendarEvents();
  const [month, setMonth] = useState(() => new Date());
  const selectedMonth = month.getMonth();
  const year = month.getFullYear();
  const prevMonth = () => setMonth(new Date(year, selectedMonth - 1, 1));
  const nextMonth = () => setMonth(new Date(year, selectedMonth + 1, 1));

  const daysInMonth = new Date(year, selectedMonth + 1, 0).getDate();
  const firstDayOfWeek = (new Date(year, selectedMonth, 1).getDay() + 6) % 7;
  const daysInPrevMonth = new Date(year, selectedMonth, 0).getDate();

  const getEventForDay = (day: number) => {
    const date = new Date(Date.UTC(year, selectedMonth, day)).toISOString().slice(0, 10);
    return chairCalendarEvents.find(evt => evt.start <= date && date <= evt.end);
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-4">
      {/* Calendar Header with Navigation */}
      <div className="flex items-center justify-between border-b border-white/5 pb-3">
        <div>
          <span className="text-xs uppercase tracking-widest text-muted block mb-0.5">
            Academic Calendar
          </span>
          <h4 className="text-base font-semibold text-heading">
            {monthNames[selectedMonth]} {year}
          </h4>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={prevMonth}
            className="w-7 h-7 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-heading flex items-center justify-center text-xs transition cursor-pointer"
            title="Previous Month"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={nextMonth}
            className="w-7 h-7 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-heading flex items-center justify-center text-xs transition cursor-pointer"
            title="Next Month"
          >
            ›
          </button>
        </div>
      </div>

      {/* Quick Month Jump Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px]">
        {chairCalendarEvents.map((item) => (
          <button
            key={item.acronym}
            type="button"
            onClick={() => setMonth(new Date(item.start + "T00:00:00"))}
            className={`px-2.5 py-1 rounded-lg border transition whitespace-nowrap cursor-pointer ${
              item.start.startsWith(year + "-" + String(selectedMonth + 1).padStart(2, "0"))
                ? "bg-primary text-canvas font-semibold border-primary"
                : "border-white/10 bg-white/[0.02] text-muted hover:text-heading"
            }`}
          >
            {item.acronym}
          </button>
        ))}
      </div>

      {/* Weekday Names Header */}
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase tracking-wider text-muted/70 py-1 border-y border-white/5">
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
              className="h-8 flex items-center justify-center text-[11px] text-muted/20 select-none"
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
              className="h-8 rounded-lg flex items-center justify-center text-[11px] text-muted hover:text-heading hover:bg-white/5 transition"
            >
              {day}
            </div>
          );
        })}
      </div>

      {/* Conference Schedule Highlights under Calendar */}
      <div className="pt-2 border-t border-white/5 space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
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
                <span className="font-semibold text-heading">{evt.acronym}</span>
                <span className="text-muted text-[11px]">({evt.city})</span>
              </div>
              <span className="text-[11px] font-mono text-primary">{evt.dates}</span>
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
  const chairConferencesCatalog = useCalendarEvents();
  const { loadingConferences, error } = useConference();
  return (
    <div className="space-y-6">
      {/* Context Bar */}
      <div className="pb-2 border-b border-white/10 text-xs">
        <span className="text-muted">
          Overview of all academic conferences under your General Chair administration.
        </span>
      </div>

      {/* 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Minimal brief conferences list (7 cols) */}
        <div className="lg:col-span-7 space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted pb-1">
            My Administered Conferences
          </div>

          <div className="space-y-3">
            {!chairConferencesCatalog.length && !error && <p role="status">
              {loadingConferences ? "Loading conferences..." : "No conferences yet. Use Create conference to get started."}
            </p>}
            {chairConferencesCatalog.map((conf) => (
              <div
                key={conf.acronym}
                className="p-5 rounded-2xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.04] transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2 h-2 rounded-full bg-primary" />
                    <h3 className="text-base font-semibold text-heading tracking-tight">
                      {conf.acronym}
                    </h3>
                  </div>
                  <div className="text-xs text-muted line-clamp-1">{conf.name}</div>
                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-muted pt-1">
                    <span className="flex items-center gap-1 text-heading">
                      📍 {conf.city}, {conf.country}
                    </span>
                    <span>·</span>
                    <span className="flex items-center gap-1 text-primary">
                      🗓️ {conf.dates}
                    </span>
                    <span>·</span>
                    <span>{conf.submissions} Submissions</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onGoToConference(conf.acronym)}
                  className="px-4 py-2.5 rounded-xl bg-primary text-canvas font-semibold text-xs hover:opacity-90 transition cursor-pointer flex items-center justify-center gap-1.5 shrink-0 shadow-sm"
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
