import {
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Plus,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { DailySchedulePanel } from '../components/timetable/DailySchedulePanel';
import { DeleteSessionModal } from '../components/timetable/DeleteSessionModal';
import { SessionFormModal } from '../components/timetable/SessionFormModal';
import { WeeklyCalendarGrid } from '../components/timetable/WeeklyCalendarGrid';
import {
  addDays,
  formatDuration,
  formatWeekRange,
  getMondayOfWeek,
  getWeekDays,
  toLocalDateString,
} from '../components/timetable/timetableUtils';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import subjectService from '../services/subjectService';
import timetableService from '../services/timetableService';

export function TimetablePage() {
  const [todayDate] = useState(() => toLocalDateString(new Date()));
  const [weekStart, setWeekStart] = useState(() => getMondayOfWeek(new Date()));
  const [selectedDate, setSelectedDate] = useState(() => toLocalDateString(new Date()));
  const [subjectFilter, setSubjectFilter] = useState('');

  const [subjects, setSubjects] = useState([]);
  const [weekSessions, setWeekSessions] = useState([]);
  const [todaySessions, setTodaySessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalState, setModalState] = useState({
    open: false,
    session: null,
    defaultDate: '',
    defaultStartTime: '09:00',
  });
  const [deletingSession, setDeletingSession] = useState(null);

  useEffect(() => {
    let active = true;

    subjectService
      .getSubjects()
      .then((res) => {
        if (active) {
          setSubjects(Array.isArray(res.data) ? res.data : []);
        }
      })
      .catch(() => {
        // Timetable request handles error banner
      });

    return () => {
      active = false;
    };
  }, []);

  const reloadAll = useCallback(
    (showSpinner = false) => {
      if (showSpinner) setLoading(true);
      setError('');

      return Promise.all([
        timetableService.getWeekSessions(weekStart, subjectFilter),
        timetableService.getTodaySessions(),
      ])
        .then(([weekRes, todayRes]) => {
          setWeekSessions(Array.isArray(weekRes.data) ? weekRes.data : []);
          setTodaySessions(Array.isArray(todayRes.data) ? todayRes.data : []);
        })
        .catch((err) => {
          setError(err.message || 'Unable to load study timetable.');
        })
        .finally(() => {
          setLoading(false);
        });
    },
    [weekStart, subjectFilter]
  );

  useEffect(() => {
    let active = true;

    Promise.all([
      timetableService.getWeekSessions(weekStart, subjectFilter),
      timetableService.getTodaySessions(),
    ])
      .then(([weekRes, todayRes]) => {
        if (active) {
          setWeekSessions(Array.isArray(weekRes.data) ? weekRes.data : []);
          setTodaySessions(Array.isArray(todayRes.data) ? todayRes.data : []);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Unable to load study timetable.');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [weekStart, subjectFilter]);

  const weekDays = getWeekDays(weekStart);

  const handlePrevWeek = () => {
    const prevStart = addDays(weekStart, -7);
    setWeekStart(prevStart);
    setSelectedDate(prevStart);
  };

  const handleNextWeek = () => {
    const nextStart = addDays(weekStart, 7);
    setWeekStart(nextStart);
    setSelectedDate(nextStart);
  };

  const handleCurrentWeek = () => {
    setWeekStart(getMondayOfWeek(todayDate));
    setSelectedDate(todayDate);
  };

  const openQuickAdd = (dateStr = selectedDate, startTime = '09:00') => {
    setModalState({
      open: true,
      session: null,
      defaultDate: dateStr,
      defaultStartTime: startTime,
    });
  };

  const handleSaveSession = async (payload) => {
    if (modalState.session) {
      await timetableService.updateSession(modalState.session.id, payload);
    } else {
      await timetableService.createSession(payload);
    }
    await reloadAll(false);
  };

  const handleDeleteSession = async (session) => {
    await timetableService.deleteSession(session.id);
    await reloadAll(false);
  };

  const weekMinutes = weekSessions.reduce(
    (sum, s) => sum + (Number(s.duration_minutes) || 0),
    0
  );
  const scheduledSubjectCount = new Set(weekSessions.map((s) => s.subject_id)).size;

  return (
    <div className="space-y-6">
      {/* KPI Summary */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Sessions This Week"
          value={weekSessions.length}
          helper={formatWeekRange(weekStart)}
          icon={CalendarDays}
        />
        <StatCard
          label="Planned Weekly Time"
          value={formatDuration(weekMinutes)}
          helper="Across Monday – Sunday"
          icon={Clock}
        />
        <StatCard
          label="Today's Sessions"
          value={todaySessions.length}
          helper={`Date: ${todayDate}`}
          icon={CalendarDays}
        />
        <StatCard
          label="Subjects Scheduled"
          value={scheduledSubjectCount}
          helper="This week"
          icon={BookOpen}
        />
      </section>

      {/* Toolbar: Week Navigation + Subject Filter + Add Button */}
      <Card>
        <CardContent className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handlePrevWeek}
              aria-label="Previous week"
            >
              <ChevronLeft className="h-4 w-4" />
              Prev
            </Button>

            <Button variant="secondary" size="sm" onClick={handleCurrentWeek}>
              Today
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={handleNextWeek}
              aria-label="Next week"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>

            <span className="ml-1 text-sm font-semibold text-slate-900">
              {formatWeekRange(weekStart)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              aria-label="Filter timetable by subject"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">All Subjects</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.subject_code} — {subject.subject_name}
                </option>
              ))}
            </select>

            <Button onClick={() => openQuickAdd(selectedDate, '09:00')}>
              <Plus className="h-4 w-4" />
              Add Session
            </Button>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          <span>{error}</span>
          <Button variant="secondary" size="sm" onClick={() => reloadAll(true)}>
            Retry
          </Button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
          <div className="flex items-center gap-2.5 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
            <span>Loading weekly timetable...</span>
          </div>
        </div>
      ) : (
        <>
          <WeeklyCalendarGrid
            weekDays={weekDays}
            sessions={weekSessions}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onQuickAdd={openQuickAdd}
            onEditSession={(session) =>
              setModalState({
                open: true,
                session,
                defaultDate: session.study_date,
                defaultStartTime: session.start_time,
              })
            }
            onDeleteSession={(session) => setDeletingSession(session)}
          />

          <DailySchedulePanel
            selectedDate={selectedDate}
            todayDate={todayDate}
            weekSessions={weekSessions}
            todaySessions={todaySessions}
            onQuickAdd={openQuickAdd}
            onEditSession={(session) =>
              setModalState({
                open: true,
                session,
                defaultDate: session.study_date,
                defaultStartTime: session.start_time,
              })
            }
            onDeleteSession={(session) => setDeletingSession(session)}
          />
        </>
      )}

      {modalState.open && (
        <SessionFormModal
          subjects={subjects}
          initialSession={modalState.session}
          defaultDate={modalState.defaultDate}
          defaultStartTime={modalState.defaultStartTime}
          onClose={() =>
            setModalState({
              open: false,
              session: null,
              defaultDate: '',
              defaultStartTime: '09:00',
            })
          }
          onSubmit={handleSaveSession}
        />
      )}

      {deletingSession && (
        <DeleteSessionModal
          session={deletingSession}
          onClose={() => setDeletingSession(null)}
          onConfirm={handleDeleteSession}
        />
      )}
    </div>
  );
}

