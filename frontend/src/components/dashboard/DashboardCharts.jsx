import { BarChart3, BookMarked, CheckCircle2 } from 'lucide-react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardHeader } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';

export function WeeklyStudyHoursChart({ data = [] }) {
  const hasAnyHours = data.some((d) => d.hours > 0);

  return (
    <Card>
      <CardHeader
        title="Weekly Study Hours"
        description="Scheduled study hours from Monday to Sunday this week."
      />
      <CardContent>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748b' }} />
              <YAxis unit="h" tick={{ fontSize: 12, fill: '#64748b' }} allowDecimals />
              <Tooltip
                formatter={(value) => [`${value} hrs`, 'Study Time']}
                labelFormatter={(label, payload) =>
                  payload?.[0]?.payload?.date ? `${label} (${payload[0].payload.date})` : label
                }
                contentStyle={{
                  borderRadius: '8px',
                  borderColor: '#e2e8f0',
                  fontSize: '12px',
                }}
              />
              <Bar
                dataKey="hours"
                name="Study Hours"
                fill="#4f46e5"
                radius={[6, 6, 0, 0]}
                maxBarSize={40}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        {!hasAnyHours && (
          <p className="mt-2 text-center text-xs text-slate-400">
            No study sessions scheduled this week yet.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function TaskCompletionChart({ data = [], totalTasks = 0 }) {
  return (
    <Card>
      <CardHeader
        title="Task Completion Breakdown"
        description="Distribution of your tasks across Completed, In Progress, and Pending."
      />
      <CardContent>
        {totalTasks === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No tasks created yet"
            description="Add study tasks to see your real-time completion breakdown."
          />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={86}
                  paddingAngle={3}
                >
                  {data.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => [`${value} tasks`, name]}
                  contentStyle={{
                    borderRadius: '8px',
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend verticalAlign="bottom" height={32} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function SubjectProgressChart({ data = [] }) {
  return (
    <Card>
      <CardHeader
        title="Subject-Wise Progress"
        description="Completion percentage per subject based on completed vs total tasks."
      />
      <CardContent>
        {data.length === 0 ? (
          <EmptyState
            icon={BookMarked}
            title="No subjects found"
            description="Create subjects and tasks to track progress per subject."
          />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="subject_code" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip
                  formatter={(value, _name, item) => [
                    `${value}% (${item.payload.completed_tasks}/${item.payload.total_tasks} tasks)`,
                    item.payload.subject_name,
                  ]}
                  contentStyle={{
                    borderRadius: '8px',
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="progress_percentage"
                  name="Progress %"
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

export function ProductivityChart({ data = [] }) {
  const hasActivity = data.some((d) => d.study_hours > 0 || d.completed_tasks > 0);

  return (
    <Card>
      <CardHeader
        title="Weekly Productivity"
        description="Daily study hours alongside completed tasks across Monday – Sunday."
      />
      <CardContent>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <ComposedChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="productivityHoursFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748b' }} />
              <YAxis
                yAxisId="hours"
                unit="h"
                tick={{ fontSize: 12, fill: '#64748b' }}
              />
              <YAxis
                yAxisId="tasks"
                orientation="right"
                allowDecimals={false}
                tick={{ fontSize: 12, fill: '#64748b' }}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: '8px',
                  borderColor: '#e2e8f0',
                  fontSize: '12px',
                }}
              />
              <Legend verticalAlign="bottom" height={32} />
              <Area
                yAxisId="hours"
                type="monotone"
                dataKey="study_hours"
                name="Study Hours"
                stroke="#4f46e5"
                strokeWidth={2}
                fill="url(#productivityHoursFill)"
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
            Complete tasks or schedule study sessions this week to see productivity trends.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

