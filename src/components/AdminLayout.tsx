import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BellRing,
  Calendar,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/requests', label: 'Blood Requests', icon: ClipboardList },
  { to: '/admin/donors', label: 'Donors Directory', icon: Users },
  { to: '/admin/camps', label: 'Blood Camps', icon: Calendar },
  { to: '/admin/messages', label: 'Messages', icon: Mail },
  { to: '/admin/profile', label: 'Profile & Password', icon: UserCog },
];

export function AdminLayout() {
  const {
    admin,
    socketConnected,
    liveRequests,
    liveMessageCount,
    logout,
    dismissLiveRequest,
    clearLiveMessageCount,
  } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const currentSection =
    ADMIN_NAV.find((item) => location.pathname.startsWith(item.to))?.label || 'Admin';

  function handleLogout() {
    logout();
    navigate('/admin/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-zinc-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white border-r border-zinc-200">
        <div className="h-16 px-6 flex items-center justify-between border-b border-zinc-200">
          <Link to="/admin/dashboard" className="font-display text-lg font-bold text-zinc-950">
            Uyir<span className="text-red-700">Blood</span>
          </Link>
          <span className="text-xs font-medium text-zinc-500">Admin</span>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => {
                  if (item.to === '/admin/messages') clearLiveMessageCount();
                }}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-red-50 text-red-800'
                      : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.to === '/admin/messages' && liveMessageCount > 0 && (
                  <span className="font-mono text-xs font-semibold text-red-700">
                    +{liveMessageCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-zinc-200 space-y-3">
          <div className="text-xs">
            <p className="font-semibold text-zinc-900 truncate">{admin?.name}</p>
            <p className="text-zinc-500 truncate">{admin?.email}</p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <Link
              to="/"
              className="text-xs font-medium text-zinc-600 hover:text-zinc-950 transition-colors"
            >
              Public Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 hover:text-red-800"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-zinc-950/40 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="fixed left-0 top-0 bottom-0 w-64 bg-white border-r border-zinc-200 flex flex-col">
            <div className="h-14 px-4 flex items-center justify-between border-b border-zinc-200">
              <span className="font-display text-lg font-bold text-zinc-950">
                Uyir<span className="text-red-700">Blood</span> Admin
              </span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {ADMIN_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => {
                      setSidebarOpen(false);
                      if (item.to === '/admin/messages') clearLiveMessageCount();
                    }}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium ${
                        isActive ? 'bg-red-50 text-red-800' : 'text-zinc-700 hover:bg-zinc-100'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="p-4 border-t border-zinc-200 flex items-center justify-between">
              <Link to="/" className="text-xs font-medium text-zinc-600">
                Public Site
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar with Breadcrumb + Live Socket Connection Indicator */}
        <header className="sticky top-0 z-20 h-14 lg:h-16 bg-white border-b border-zinc-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin navigation"
              className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-zinc-700 hover:bg-zinc-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-zinc-500 truncate">
              <span>Admin</span>
              <span className="mx-2 text-zinc-300">/</span>
              <span className="font-semibold text-zinc-950">{currentSection}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {/* Genuine live Socket.io telemetry indicator */}
            <div className="flex items-center gap-2 text-xs text-zinc-600 whitespace-nowrap">
              <span
                className={`w-2 h-2 rounded-full ${
                  socketConnected ? 'bg-green-600' : 'bg-zinc-400'
                }`}
                aria-hidden="true"
              />
              <span>{socketConnected ? 'Live Alerts Active' : 'Reconnecting'}</span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 border border-zinc-200 hover:bg-zinc-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Sign Out
            </button>
          </div>
        </header>

        {/* Live Real-Time New Blood Request Popup Stack (Socket.io) */}
        {liveRequests.length > 0 && (
          <div
            aria-live="assertive"
            className="fixed bottom-4 right-4 z-50 w-96 max-w-[calc(100vw-2rem)] space-y-2.5"
          >
            {liveRequests.map((req) => (
              <div
                key={req._id}
                className="bg-zinc-950 text-white border border-zinc-800 rounded-xl p-4 shadow-xl space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 text-red-400 text-xs font-semibold">
                    <BellRing className="w-4 h-4 shrink-0" />
                    <span>New Blood Request · {req.urgency}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => dismissLiveRequest(req._id)}
                    aria-label="Dismiss notification"
                    className="text-zinc-400 hover:text-white p-1"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-sm">
                  <p className="font-semibold">
                    {req.bloodGroup} ({req.units} unit{req.units > 1 ? 's' : ''}) — {req.receiverName}
                  </p>
                  <p className="text-xs text-zinc-300 mt-0.5">
                    {req.hospital} · {req.area}, {req.district}
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      dismissLiveRequest(req._id);
                      navigate(`/admin/requests?inspect=${encodeURIComponent(req._id)}`);
                    }}
                    className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-md transition-colors"
                  >
                    Inspect &amp; Find Donors
                  </button>
                  <button
                    type="button"
                    onClick={() => dismissLiveRequest(req._id)}
                    className="px-3 py-1.5 text-zinc-300 hover:text-white text-xs font-medium"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
