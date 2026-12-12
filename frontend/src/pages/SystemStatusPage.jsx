import { Activity, CheckCircle2, Database, RefreshCw, Server, XCircle } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useApiHealth } from '../hooks/useApiHealth';

export function SystemStatusPage() {
  const { health, welcome, checks, loading, error, isConnected, latencyMs, refreshHealth } =
    useApiHealth();

  const dbConnected = Boolean(health?.data?.database?.connected);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Connection Diagnostics"
          description="Live verification of React -> Vite Proxy / Axios -> Laravel 13 -> MySQL."
          action={
            <Button size="sm" loading={loading} onClick={refreshHealth}>
              {!loading && <RefreshCw className="h-3.5 w-3.5" />}
              Run Health Check
            </Button>
          }
        />
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="flex items-center gap-3 rounded-lg border border-slate-200 p-4">
            {isConnected ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            ) : (
              <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
            )}
            <div>
              <p className="text-xs font-medium text-slate-500">REST API (/api/hello)</p>
              <p className="text-sm font-semibold text-slate-900">
                {welcome?.success ? 'Reachable' : error ? 'Unreachable' : 'Checking...'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-lg border border-slate-200 p-4">
            <Server className="h-5 w-5 shrink-0 text-indigo-600" />
            <div>
              <p className="text-xs font-medium text-slate-500">Backend Runtime</p>
              <p className="text-sm font-semibold text-slate-900">
                {health?.data?.app
                  ? `Laravel ${health.data.app.laravel_version} / PHP ${health.data.app.php_version}`
                  : '—'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-lg border border-slate-200 p-4">
            <Database className="h-5 w-5 shrink-0 text-indigo-600" />
            <div className="flex-1">
              <p className="text-xs font-medium text-slate-500">Database Status</p>
              <div className="mt-0.5 flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  {health?.data?.database?.driver ?? 'mysql'}
                </span>
                <StatusBadge tone={dbConnected ? 'success' : 'error'}>
                  {dbConnected ? 'Connected' : 'Disconnected'}
                </StatusBadge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader
          title="Measured API Response Latency (ms)"
          description="Built strictly from real health-check pings made in this session (click 'Run Health Check' to add live samples)."
          action={
            latencyMs !== null && (
              <StatusBadge tone="indigo">
                <Activity className="h-3 w-3" />
                Latest: {latencyMs} ms
              </StatusBadge>
            )
          }
        />
        <CardContent>
          {checks.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No successful health check samples recorded yet.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={checks} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="latencyFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="time" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis unit="ms" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip
                    formatter={(value) => [`${value} ms`, 'Latency']}
                    contentStyle={{
                      borderRadius: '8px',
                      borderColor: '#e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="latencyMs"
                    stroke="#4f46e5"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#latencyFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

