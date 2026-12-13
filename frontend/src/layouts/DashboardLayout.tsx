import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  BrainCircuit,
  ChevronLeft,
  ChevronRight,
  Cpu,
  HardDrive,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true, adminOnly: false },
  { to: '/app/monitoring', label: 'Fleet Monitoring', icon: Activity, adminOnly: false },
  { to: '/app/predictions', label: 'AI Diagnostics', icon: BrainCircuit, adminOnly: false },
  { to: '/app/safety', label: 'Alerts & Safety', icon: ShieldAlert, adminOnly: false },
  { to: '/app/devices', label: 'Asset Management', icon: HardDrive, adminOnly: false },
  { to: '/app/analytics', label: 'Reports', icon: BarChart3, adminOnly: false },
  { to: '/app/diagnostics', label: 'System Diagnostics', icon: Cpu, adminOnly: true },
  { to: '/app/settings', label: 'Settings', icon: Settings, adminOnly: false },
];

export const DashboardLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';

  const visibleNav = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-[#222834] px-4">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="glow-orange-sm flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FF6B1A] font-mono text-sm font-black text-white">
              RG
            </div>
            {!collapsed && (
              <div className="truncate">
                <div className="text-sm font-bold tracking-wide text-white">QNX ROBOGUARD</div>
                <div className="font-mono text-[10px] tracking-widest text-slate-400">
                  MOTOR OPERATIONS
                </div>
              </div>
            )}
          </div>
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden rounded-md p-1 text-slate-400 hover:bg-[#1A1F29] hover:text-white lg:block"
            aria-label="Toggle sidebar"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
          <button
            onClick={() => setMobileOpen(false)}
            className="rounded-md p-1 text-slate-400 hover:text-white lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-4 flex flex-col gap-1 px-2.5">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'border border-[#FF6B1A]/35 bg-[#FF6B1A]/12 text-white shadow-[0_0_16px_rgba(255,107,26,0.1)]'
                      : 'border border-transparent text-slate-400 hover:bg-[#141820] hover:text-slate-100'
                  }`
                }
                title={collapsed ? item.label : undefined}
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`h-4.5 w-4.5 shrink-0 transition ${
                        isActive ? 'text-[#FF6B1A]' : 'text-slate-400 group-hover:text-slate-200'
                      }`}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#222834] p-3">
        {!collapsed && user && (
          <div className="mb-2.5 rounded-xl border border-[#222834] bg-[#141820] px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <div className="truncate text-xs font-semibold text-white">{user.name}</div>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                  isAdmin ? 'bg-cyan-500/20 text-cyan-300' : 'bg-[#FF6B1A]/20 text-[#FF8A47]'
                }`}
              >
                {user.role}
              </span>
            </div>
            <div className="mt-0.5 truncate font-mono text-[10px] text-slate-400">{user.email}</div>
          </div>
        )}
        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#222834] bg-[#141820] px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#090B0E] text-[#F1F5F9]">
      <aside
        className={`hidden shrink-0 border-r border-[#222834] bg-[#0D1015] transition-all duration-200 lg:block ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 border-r border-[#222834] bg-[#0D1015]">
            <SidebarContent />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#222834] bg-[#090B0E]/90 px-4 backdrop-blur-md lg:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-[#222834] bg-[#141820] p-2 text-slate-300 hover:text-white lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden items-center gap-2 sm:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span className="font-mono text-xs text-slate-400">
                PLANT FLOOR TELEMETRY &amp; PREDICTIVE SAFETY
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <NavLink
              to="/app/safety"
              className="flex items-center gap-2 rounded-lg border border-[#222834] bg-[#141820] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-[#FF6B1A]/50 hover:text-white"
            >
              <Bell className="h-3.5 w-3.5 text-[#FF6B1A]" />
              <span>Alerts &amp; Safety</span>
            </NavLink>
            {isAdmin && (
              <NavLink
                to="/app/diagnostics"
                className="flex items-center gap-2 rounded-lg border border-[#222834] bg-[#141820] px-3 py-1.5 font-mono text-xs text-cyan-400 transition hover:border-cyan-500/50"
              >
                <Cpu className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">System Diagnostics</span>
              </NavLink>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
