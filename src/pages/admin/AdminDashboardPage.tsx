import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { formatShortDate, type DashboardAnalytics } from '../../../shared/types.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { api, extractApiError } from '../../services/api.ts';

const STATUS_COLORS: Record<string, string> = {
  Pending: '#D97706',
  Contacted: '#2563EB',
  Fulfilled: '#16A34A',
  Rejected: '#71717A',
};

export function AdminDashboardPage() {
  const { liveRequests } = useAuth();
  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    setError('');
    try {
      const { data } = await api.get<DashboardAnalytics>('/admin/dashboard');
      setAnalytics(data);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load dashboard analytics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  // Re-sync analytics when a new real-time blood request arrives via Socket.io
  useEffect(() => {
    if (liveRequests.length > 0) {
      fetchDashboard();
    }
  }, [liveRequests.length, fetchDashboard]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-24 bg-white border border-zinc-200 rounded-xl p-4" />
          ))}
        </div>
        <div className="h-72 bg-white border border-zinc-200 rounded-xl" />
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-sm text-red-800">
        {error || 'Dashboard data unavailable.'}
      </div>
    );
  }

  const { summary } = analytics;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 tracking-tight">
            Coordination Overview
          </h1>
          <p className="text-sm text-zinc-600 mt-0.5">
            Live blood donor coverage and emergency request status across Tamil Nadu.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchDashboard}
          className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] bg-white border border-zinc-200 hover:bg-zinc-50 text-xs font-semibold text-zinc-800 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Data
        </button>
      </div>

      {/* 5 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-zinc-500">Total Donors</p>
          <p className="mt-2 font-mono tabular-nums text-2xl sm:text-3xl font-bold text-zinc-950">
            {summary.totalDonors}
          </p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-zinc-500">Available Donors</p>
          <p className="mt-2 font-mono tabular-nums text-2xl sm:text-3xl font-bold text-green-700">
            {summary.availableDonors}
          </p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-zinc-500">Total Requests</p>
          <p className="mt-2 font-mono tabular-nums text-2xl sm:text-3xl font-bold text-zinc-950">
            {summary.totalRequests}
          </p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-zinc-500">Pending Requests</p>
          <p className="mt-2 font-mono tabular-nums text-2xl sm:text-3xl font-bold text-amber-700">
            {summary.pendingRequests}
          </p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 col-span-2 lg:col-span-1">
          <p className="text-xs font-medium text-zinc-500">Fulfilled Requests</p>
          <p className="mt-2 font-mono tabular-nums text-2xl sm:text-3xl font-bold text-red-700">
            {summary.fulfilledRequests}
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Bar Chart: Donors by Blood Group */}
        <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-xl p-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-bold text-zinc-950">
              Donors by Blood Group
            </h2>
            <p className="text-xs text-zinc-500">Total registered vs. currently available donors</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.donorsByBloodGroup} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
                <XAxis dataKey="bloodGroup" interval={0} tick={{ fontSize: 11, fill: '#3F3F46' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#71717A' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="count" name="Total Donors" fill="#B91C1C" radius={[4, 4, 0, 0]} />
                <Bar dataKey="available" name="Available" fill="#15803D" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie Chart: Requests by Status */}
        <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-xl p-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-bold text-zinc-950">Requests by Status</h2>
            <p className="text-xs text-zinc-500">Distribution across coordination workflow</p>
          </div>
          <div className="h-64 w-full">
            {analytics.requestsByStatus.every((r) => r.count === 0) ? (
              <div className="h-full flex items-center justify-center text-sm text-zinc-500">
                No blood requests submitted yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.requestsByStatus.filter((r) => r.count > 0)}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="46%"
                    outerRadius={78}
                    innerRadius={42}
                    paddingAngle={2}
                  >
                    {analytics.requestsByStatus
                      .filter((r) => r.count > 0)
                      .map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={STATUS_COLORS[entry.status] || '#52525B'}
                        />
                      ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Line Chart: Requests Over Time */}
        <div className="lg:col-span-12 bg-white border border-zinc-200 rounded-xl p-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-bold text-zinc-950">
              Blood Requests Over Time (Last 14 Days)
            </h2>
            <p className="text-xs text-zinc-500">Daily incoming requests vs. fulfilled matches</p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.requestsOverTime} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#52525B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#71717A' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="requests"
                  name="Incoming Requests"
                  stroke="#B91C1C"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="fulfilled"
                  name="Fulfilled"
                  stroke="#15803D"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Requests Table */}
      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between gap-4">
          <h2 className="font-display text-base font-bold text-zinc-950">Recent Blood Requests</h2>
          <Link
            to="/admin/requests"
            className="text-xs font-semibold text-red-700 hover:text-red-800 inline-flex items-center gap-1 whitespace-nowrap"
          >
            Manage all requests
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
                <th className="py-3 px-4">Receiver</th>
                <th className="py-3 px-4">Group</th>
                <th className="py-3 px-4">Location &amp; Hospital</th>
                <th className="py-3 px-4">Urgency</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Required By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {analytics.recentRequests.map((req) => (
                <tr key={req._id} className="hover:bg-zinc-50/80">
                  <td className="py-3 px-4">
                    <Link
                      to={`/admin/requests?inspect=${encodeURIComponent(req._id)}`}
                      className="font-semibold text-zinc-950 hover:text-red-700"
                    >
                      {req.receiverName}
                    </Link>
                    <p className="text-xs font-mono tabular-nums text-zinc-500">{req.mobile}</p>
                  </td>
                  <td className="py-3 px-4 font-display font-bold text-red-700">
                    {req.bloodGroup}{' '}
                    <span className="font-mono text-xs font-normal text-zinc-500">
                      ({req.units}u)
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <p className="text-zinc-900 truncate max-w-xs">{req.hospital}</p>
                    <p className="text-xs text-zinc-500">
                      {req.area}, {req.district}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-xs font-semibold">
                    <span
                      className={
                        req.urgency === 'Critical'
                          ? 'text-red-700'
                          : req.urgency === 'Urgent'
                            ? 'text-amber-700'
                            : 'text-zinc-600'
                      }
                    >
                      {req.urgency}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs font-semibold">
                    <span
                      className={
                        req.status === 'Fulfilled'
                          ? 'text-green-700'
                          : req.status === 'Pending'
                            ? 'text-amber-700'
                            : req.status === 'Contacted'
                              ? 'text-blue-700'
                              : 'text-zinc-500'
                      }
                    >
                      {req.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-zinc-600">
                    {formatShortDate(req.requiredDate)}
                  </td>
                </tr>
              ))}
              {analytics.recentRequests.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-zinc-500">
                    No blood requests submitted yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
