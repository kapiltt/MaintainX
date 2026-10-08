import { Bell, Building2, LayoutDashboard, LogOut, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Badge } from '../components/Badge'
import { Button } from '../components/Button'
import { useAuth } from '../hooks/useAuth'

export function AppLayout() {
  const { user, selectedOrganization, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const isNavItemActive = (to: string) => {
    if (to === '/dashboard') return pathname === '/dashboard'
    if (to.endsWith('/activity')) return pathname.endsWith('/activity')
    if (to === '/organizations') {
      return pathname.startsWith('/organizations') && !pathname.endsWith('/activity')
    }
    return pathname === to
  }

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/organizations', label: 'Organizations', icon: Building2 },
    ...(selectedOrganization
      ? [
          {
            to: `/organizations/${selectedOrganization.id}/activity`,
            label: 'Notifications',
            icon: Bell,
          },
        ]
      : []),
  ]

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-4 xl:gap-6">
            <Link to="/dashboard" className="flex shrink-0 items-center gap-2 text-indigo-600">
              <Building2 className="h-6 w-6" />
              <span className="text-lg font-bold tracking-tight text-slate-900">MaintainX</span>
            </Link>

            <nav className="hidden items-center gap-1 lg:flex">
              {navItems.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={() =>
                      `inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                        isNavItemActive(item.to)
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </NavLink>
                )
              })}
            </nav>
          </div>

          <div className="hidden shrink-0 items-center gap-3 lg:flex">
            {selectedOrganization && (
              <div
                title={`${selectedOrganization.name}${selectedOrganization.current_user_role_label ? ` — ${selectedOrganization.current_user_role_label}` : ''}`}
                className="flex max-w-[250px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5"
              >
                <span className="truncate text-xs font-medium text-slate-700">{selectedOrganization.name}</span>
                {selectedOrganization.current_user_role_label && (
                  <Badge variant="indigo">{selectedOrganization.current_user_role_label}</Badge>
                )}
              </div>
            )}

            <div className="max-w-[150px] text-right">
              <p className="truncate text-sm font-medium text-slate-900">{user?.full_name}</p>
              <p className="hidden truncate text-xs text-slate-500 xl:block">{user?.email}</p>
            </div>

            <Button
              variant="ghost"
              size="sm"
              className="shrink-0 whitespace-nowrap"
              onClick={handleLogout}
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              Sign out
            </Button>
          </div>

          <button
            type="button"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">{user?.full_name}</p>
                <p className="truncate text-xs text-slate-500">{user?.email}</p>
              </div>
              {selectedOrganization && (
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1">
                  <span className="max-w-[160px] truncate text-xs font-medium text-slate-700">
                    {selectedOrganization.name}
                  </span>
                  {selectedOrganization.current_user_role_label && (
                    <Badge variant="indigo">{selectedOrganization.current_user_role_label}</Badge>
                  )}
                </div>
              )}
            </div>

            <nav className="flex flex-col gap-1">
              {navItems.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={() =>
                      `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                        isNavItemActive(item.to) ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </NavLink>
                )
              })}
              <button
                type="button"
                onClick={handleLogout}
                className="mt-2 flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                Sign out
              </button>
            </nav>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  )
}
