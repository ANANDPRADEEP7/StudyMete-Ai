import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Card } from '../ui/Card';
import {
  computeHourBounds,
  formatDuration,
  formatTime12h,
  timeToMinutes,
} from './timetableUtils';

const HOUR_HEIGHT = 60; // px per hour

export function WeeklyCalendarGrid({
  weekDays,
  sessions,
  selectedDate,
  onSelectDate,
  onQuickAdd,
  onEditSession,
  onDeleteSession,
}) {
  const { minHour, maxHour } = computeHourBounds(sessions);
  const hours = Array.from({ length: maxHour - minHour }, (_, i) => minHour + i);
  const gridHeight = hours.length * HOUR_HEIGHT;
  const startMinuteOffset = minHour * 60;

  const sessionsByDay = new Map();
  for (const day of weekDays) {
    sessionsByDay.set(day.date, []);
  }
  for (const session of sessions) {
    const bucket = sessionsByDay.get(session.study_date);
    if (bucket) bucket.push(session);
  }

  return (
    <Card className="overflow-hidden">
      {/* Desktop Monday-Sunday Time-Slot Calendar */}
      <div className="hidden lg:block overflow-x-auto">
        <div className="min-w-[820px]">
          {/* Day Headers (Mon -> Sun) */}
          <div className="grid grid-cols-[68px_repeat(7,minmax(0,1fr))] border-b border-slate-200 bg-slate-50/80">
            <div className="border-r border-slate-200 px-2 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Time
            </div>
            {weekDays.map((day) => {
              const isSelected = day.date === selectedDate;
              return (
                <button
                  key={day.date}
                  type="button"
                  onClick={() => onSelectDate(day.date)}
                  className={`border-r last:border-r-0 border-slate-200 px-2 py-2.5 text-center transition-colors cursor-pointer ${
                    day.isToday
                      ? 'bg-indigo-50/90'
                      : isSelected
                        ? 'bg-slate-100'
                        : 'hover:bg-slate-100/70'
                  }`}
                >
                  <p
                    className={`text-[11px] font-semibold uppercase tracking-wider ${
                      day.isToday ? 'text-indigo-600' : 'text-slate-500'
                    }`}
                  >
                    {day.shortDay}
                  </p>
                  <p
                    className={`mt-0.5 text-xs font-bold ${
                      day.isToday
                        ? 'text-indigo-700'
                        : isSelected
                          ? 'text-slate-900'
                          : 'text-slate-700'
                    }`}
                  >
                    {day.dateLabel}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Time Grid */}
          <div
            className="relative grid grid-cols-[68px_repeat(7,minmax(0,1fr))]"
            style={{ height: `${gridHeight}px` }}
          >
            {/* Left hour labels */}
            <div className="border-r border-slate-200 bg-slate-50/40">
              {hours.map((hour) => (
                <div
                  key={hour}
                  style={{ height: `${HOUR_HEIGHT}px` }}
                  className="border-b border-slate-100 pr-2 pt-1 text-right text-[11px] font-medium text-slate-400"
                >
                  {formatTime12h(`${String(hour).padStart(2, '0')}:00`)}
                </div>
              ))}
            </div>

            {/* 7 Day Columns */}
            {weekDays.map((day) => {
              const daySessions = sessionsByDay.get(day.date) || [];

              return (
                <div
                  key={day.date}
                  className={`relative border-r last:border-r-0 border-slate-200 ${
                    day.isToday ? 'bg-indigo-50/25' : ''
                  }`}
                >
                  {/* Clickable hour slots */}
                  {hours.map((hour) => {
                    const slotTime = `${String(hour).padStart(2, '0')}:00`;
                    return (
                      <button
                        key={hour}
                        type="button"
                        onClick={() => onQuickAdd(day.date, slotTime)}
                        title={`Schedule on ${day.fullDay} at ${formatTime12h(slotTime)}`}
                        style={{ height: `${HOUR_HEIGHT}px` }}
                        className="group block w-full border-b border-slate-100 text-left transition-colors hover:bg-indigo-50/40 cursor-pointer"
                      >
                        <span className="hidden group-hover:inline-flex items-center gap-0.5 pl-1.5 pt-1 text-[10px] font-medium text-indigo-600">
                          <Plus className="h-3 w-3" /> Add
                        </span>
                      </button>
                    );
                  })}

                  {/* Positioned session blocks */}
                  {daySessions.map((session) => {
                    const startMins = timeToMinutes(session.start_time);
                    const endMins = timeToMinutes(session.end_time);
                    const topPx = ((startMins - startMinuteOffset) / 60) * HOUR_HEIGHT;
                    const rawHeight = ((endMins - startMins) / 60) * HOUR_HEIGHT;
                    const heightPx = Math.max(rawHeight - 2, 28);
                    const color = session.subject?.color || '#4f46e5';

                    return (
                      <div
                        key={session.id}
                        style={{
                          top: `${topPx + 1}px`,
                          height: `${heightPx}px`,
                          backgroundColor: `${color}18`,
                          borderLeftColor: color,
                        }}
                        className="group absolute inset-x-1 z-10 flex flex-col justify-between overflow-hidden rounded-md border border-slate-200/80 border-l-4 px-2 py-1 shadow-xs transition-shadow hover:z-20 hover:shadow-md"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className="truncate text-[10px] font-bold uppercase tracking-wide"
                              style={{ color }}
                            >
                              {session.subject?.subject_code || 'STUDY'}
                            </span>

                            <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onEditSession(session);
                                }}
                                className="rounded p-0.5 text-slate-600 hover:bg-white cursor-pointer"
                                aria-label={`Edit ${session.topic}`}
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteSession(session);
                                }}
                                className="rounded p-0.5 text-rose-600 hover:bg-white cursor-pointer"
                                aria-label={`Delete ${session.topic}`}
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>

                          <p className="truncate text-xs font-semibold text-slate-900">
                            {session.topic}
                          </p>
                        </div>

                        {heightPx >= 46 && (
                          <p className="truncate text-[10px] font-medium text-slate-600">
                            {formatTime12h(session.start_time)} – {formatTime12h(session.end_time)}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Responsive Mobile / Tablet Monday-Sunday List */}
      <div className="divide-y divide-slate-200 lg:hidden">
        {weekDays.map((day) => {
          const daySessions = sessionsByDay.get(day.date) || [];
          const isSelected = day.date === selectedDate;

          return (
            <div
              key={day.date}
              className={`p-4 ${day.isToday ? 'bg-indigo-50/35' : ''}`}
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectDate(day.date)}
                  className="flex items-center gap-2 text-left cursor-pointer"
                >
                  <span
                    className={`text-sm font-bold ${
                      day.isToday
                        ? 'text-indigo-700'
                        : isSelected
                          ? 'text-slate-900'
                          : 'text-slate-800'
                    }`}
                  >
                    {day.fullDay}
                  </span>
                  <span className="text-xs text-slate-500">{day.dateLabel}</span>
                  {day.isToday && (
                    <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                      Today
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onQuickAdd(day.date, '09:00')}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>

              {daySessions.length === 0 ? (
                <p className="mt-2 text-xs text-slate-400">No sessions scheduled.</p>
              ) : (
                <div className="mt-3 space-y-2">
                  {daySessions.map((session) => {
                    const color = session.subject?.color || '#4f46e5';
                    return (
                      <div
                        key={session.id}
                        style={{ borderLeftColor: color }}
                        className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 border-l-4 bg-white p-3"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="text-[11px] font-bold uppercase"
                              style={{ color }}
                            >
                              {session.subject?.subject_code}
                            </span>
                            <span className="text-xs font-medium text-slate-500">
                              {formatTime12h(session.start_time)} –{' '}
                              {formatTime12h(session.end_time)} ({formatDuration(session.duration_minutes)})
                            </span>
                          </div>
                          <p className="mt-0.5 text-sm font-semibold text-slate-900">
                            {session.topic}
                          </p>
                          {session.notes && (
                            <p className="mt-0.5 text-xs text-slate-500">{session.notes}</p>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditSession(session)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                            aria-label={`Edit ${session.topic}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSession(session)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                            aria-label={`Delete ${session.topic}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

