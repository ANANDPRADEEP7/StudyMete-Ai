import {
  AlertTriangle,
  BellRing,
  CalendarClock,
  Clock,
  GraduationCap,
} from 'lucide-react';

export const NOTIFICATION_TYPES = [
  {
    value: 'upcoming_task_deadline',
    label: 'Upcoming Task Deadline',
    tone: 'warning',
    icon: Clock,
  },
  {
    value: 'overdue_task',
    label: 'Overdue Task',
    tone: 'error',
    icon: AlertTriangle,
  },
  {
    value: 'upcoming_study_session',
    label: 'Upcoming Study Session',
    tone: 'indigo',
    icon: CalendarClock,
  },
  {
    value: 'daily_study_reminder',
    label: 'Daily Study Reminder',
    tone: 'success',
    icon: BellRing,
  },
  {
    value: 'exam_reminder',
    label: 'Exam Reminder',
    tone: 'indigo',
    icon: GraduationCap,
  },
];

export function getNotificationMeta(type) {
  return (
    NOTIFICATION_TYPES.find((item) => item.value === type) ?? {
      value: type,
      label: 'Notification',
      tone: 'neutral',
      icon: BellRing,
    }
  );
}

