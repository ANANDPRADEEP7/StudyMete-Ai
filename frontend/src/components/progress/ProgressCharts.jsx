import { BarChart3, BookMarked, Calendar } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardHeader } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';

export function WeeklyProductivityChart({ data = [] }) {
  const hasActivity = data.some((d) => d.study_hours > 0 || d.completed_tasks > 0);

  return (
    <Card>
      <CardHeader
        title="Weekly Productivity"
        description="Monday–Sunday study hours and completed tasks for the current week."
      />
      <CardContent>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <ComposedChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748b' }} />
              <YAxis yAxisId="hours" unit="h" tick={{ fontSize: 12, fill: '#64748b' }} />
              <YAxis
                yAxisId="tasks"
                orientation="right"
                allowDecimals={false}
                tick={{ fontSize: 12, fill: '#64748b' }}
              />
              <Tooltip
                labelFormatter={(label, payload) =>
                  payload?.[0]?.payload?.date ? `${label} (${payload[0].payload.date})` : label
                }
                contentStyle={{
                  borderRadius: '8px',
                  borderColor: '#e2e8f0',
                  fontSize: '12px',
                }}
              />
              <Legend verticalAlign="bottom" height={32} />
              <Bar
                yAxisId="hours"
                dataKey="study_hours"
                name="Study Hours"
                fill="#4f46e5"
                radius={[6, 6, 0, 0]}
                maxBarSize={36}
              />
              <Line
                yAxisId="tasks"
                type="monotone"
                dataKey="completed_tasks"
                name="Completed Tasks"
                stroke="#10b981"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        {!hasActivity && (
          <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-slate-400">
            <BarChart3 className="h-3.5 w-3.5" />
            No study sessions or completed tasks recorded yet this week.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function MonthlyProductivityChart({ data = [], monthLabel = 'This Month' }) {
  const hasActivity = data.some((d) => d.study_hours > 0 || d.completed_tasks > 0);

  return (
    <Card>
      <CardHeader
        title={`Monthly Productivity (${monthLabel})`}
        description="Day-by-day study hours and completed tasks across the current month."
      />
      <CardContent>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <AreaChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="monthlyHoursFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0284c7" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#0284c7" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="monthlyTasksFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="day_number"
                tick={{ fontSize: 11, fill: '#64748b' }}
                interval="preserveStartEnd"
              />
              <YAxis unit="h" tick={{ fontSize: 12, fill: '#64748b' }} />
              <Tooltip
                labelFormatter={(_label, payload) =>
                  payload?.[0]?.payload?.day || ''
                }
                contentStyle={{
                  borderRadius: '8px',
                  borderColor: '#e2e8f0',
                  fontSize: '12px',
                }}
              />
              <Legend verticalAlign="bottom" height={32} />
              <Area
                type="monotone"
                dataKey="study_hours"
                name="Study Hours"
                stroke="#0284c7"
                strokeWidth={2}
                fill="url(#monthlyHoursFill)"
              />
              <Area
                type="monotone"
                dataKey="completed_tasks"
                name="Completed Tasks"
                stroke="#10b981"
                strokeWidth={2}
                fill="url(#monthlyTasksFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        {!hasActivity && (
          <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-slate-400">
            <Calendar className="h-3.5 w-3.5" />
            No monthly study activity recorded yet.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function SubjectStudyHoursChart({ data = [] }) {
  return (
    <Card>
      <CardHeader
        title="Subject Study Hours & Task Completion"
        description="Actual hours logged per subject alongside task completion rate."
      />
      <CardContent>
        {data.length === 0 ? (
          <EmptyState
            icon={BookMarked}
            title="No subjects to compare yet"
            description="Add subjects, tasks, and study sessions to see subject-level breakdowns."
          />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="subject_code" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis unit="h" tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip
                  formatter={(value, _name, item) => [
                    `${value}h • ${item.payload.completion_percentage}% tasks done`,
                    item.payload.subject_name,
                  ]}
                  contentStyle={{
                    borderRadius: '8px',
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="study_hours"
                  name="Study Hours"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={44}
                >
                  {data.map((entry) => (
                    <Cell key={entry.subject_id} fill={entry.color || '#4f46e5'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

