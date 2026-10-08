import { Building2, ShieldCheck, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { useAuth } from '../../hooks/useAuth'

export function DashboardPage() {
  const { user, organizations, selectedOrganization } = useAuth()

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome back, {user?.first_name}</h1>
          <p className="mt-1 text-sm text-slate-500">
            Phase 1 Enterprise Foundation — Multi-tenant Identity &amp; Organization Workspace
          </p>
        </div>

        <Link to="/organizations">
          <Button variant="secondary">
            <Building2 className="h-4 w-4" />
            Manage Organizations
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Active Organization</p>
              <p className="mt-2 text-lg font-semibold text-slate-900">
                {selectedOrganization ? selectedOrganization.name : 'None selected'}
              </p>
            </div>
            <Building2 className="h-5 w-5 text-indigo-600" />
          </div>
          <div className="mt-4 flex flex-wrap gap-4">
            {selectedOrganization ? (
              <>
                <Link
                  to={`/organizations/${selectedOrganization.id}/buildings`}
                  className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
                >
                  Manage buildings &rarr;
                </Link>
                <Link
                  to={`/organizations/${selectedOrganization.id}`}
                  className="text-sm font-medium text-slate-600 hover:text-slate-900"
                >
                  Org profile
                </Link>
              </>
            ) : (
              <Link to="/organizations" className="text-sm font-medium text-indigo-600 hover:text-indigo-500">
                Select or create an organization &rarr;
              </Link>
            )}
          </div>
        </Card>

        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Organization Role</p>
              <div className="mt-2">
                {selectedOrganization?.current_user_role_label ? (
                  <Badge variant="indigo">{selectedOrganization.current_user_role_label}</Badge>
                ) : (
                  <span className="text-sm text-slate-500">No active role selected</span>
                )}
              </div>
            </div>
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-4 text-xs text-slate-500">
            Platform Super Admin: {user?.super_admin ? 'Enabled' : 'Standard User'}
          </p>
        </Card>

        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Your Organizations</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{organizations.length}</p>
            </div>
            <Users className="h-5 w-5 text-slate-600" />
          </div>
          <div className="mt-4">
            {selectedOrganization ? (
              <Link
                to={`/organizations/${selectedOrganization.id}/members`}
                className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
              >
                View organization members &rarr;
              </Link>
            ) : (
              <span className="text-xs text-slate-500">Select an organization to view members</span>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
