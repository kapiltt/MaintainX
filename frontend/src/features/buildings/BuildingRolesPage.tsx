import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Users } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Alert } from '../../components/Alert'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { Input } from '../../components/Input'
import { Select } from '../../components/Select'
import { Spinner } from '../../components/Spinner'
import { useAuth } from '../../hooks/useAuth'
import { buildingsApi } from '../../services/api/buildings'
import { ORGANIZATION_ROLES, type OrganizationRole } from '../../types/organization'
import { extractApiErrorMessage } from '../../utils/error'

export function BuildingRolesPage() {
  const { id: orgId, buildingId } = useParams<{ id: string; buildingId: string }>()
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [memberForm, setMemberForm] = useState<{ email: string; role: OrganizationRole }>({
    email: '',
    role: 'building_admin',
  })

  const buildingQuery = useQuery({
    queryKey: ['building', orgId, buildingId],
    queryFn: () => buildingsApi.get(orgId!, buildingId!),
    enabled: Boolean(orgId && buildingId),
  })

  const membersQuery = useQuery({
    queryKey: ['building-members', orgId, buildingId],
    queryFn: () => buildingsApi.listMembers(orgId!, buildingId!),
    enabled: Boolean(orgId && buildingId),
    retry: false,
  })

  const canManage = Boolean(
    user?.super_admin || buildingQuery.data?.effective_user_role === 'building_admin',
  )

  const assignMemberMutation = useMutation({
    mutationFn: () => buildingsApi.assignMemberRole(orgId!, buildingId!, memberForm),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['building-members', orgId, buildingId] })
      setMemberForm({ email: '', role: 'building_admin' })
      setFeedback({ type: 'success', text: 'Building role assigned.' })
    },
    onError: (err) => setFeedback({ type: 'error', text: extractApiErrorMessage(err) }),
  })

  if (buildingQuery.isLoading || membersQuery.isLoading) {
    return <Spinner label="Loading building roles..." />
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Building Roles — {buildingQuery.data?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Assign building-specific role overrides for organization members.
          </p>
        </div>

        <Link to={`/organizations/${orgId}/buildings/${buildingId}`}>
          <Button variant="secondary">
            <ArrowLeft className="h-4 w-4" />
            Back to Building
          </Button>
        </Link>
      </div>

      {feedback && <Alert variant={feedback.type}>{feedback.text}</Alert>}

      {canManage && (
        <Card
          title="Assign Building-Specific Role"
          description="Override an organization member's role for this building only."
        >
          <form
            onSubmit={(e) => {
              e.preventDefault()
              assignMemberMutation.mutate()
            }}
            className="grid grid-cols-1 items-end gap-4 sm:grid-cols-3"
          >
            <Input
              label="Member Email"
              type="email"
              placeholder="member@company.com"
              value={memberForm.email}
              onChange={(e) => setMemberForm((p) => ({ ...p, email: e.target.value }))}
            />
            <Select
              label="Building Role"
              options={ORGANIZATION_ROLES}
              value={memberForm.role}
              onChange={(e) => setMemberForm((p) => ({ ...p, role: e.target.value as OrganizationRole }))}
            />
            <Button type="submit" isLoading={assignMemberMutation.isPending}>
              <Users className="h-4 w-4" />
              Save Role Override
            </Button>
          </form>
        </Card>
      )}

      <Card title="Building Role Overrides">
        {(membersQuery.data ?? []).length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No building-specific overrides set. Members inherit their organization role.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 text-sm">
            {(membersQuery.data ?? []).map((m) => (
              <li key={m.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-medium text-slate-900">{m.user.full_name}</p>
                  <p className="text-xs text-slate-500">{m.user.email}</p>
                </div>
                <Badge variant="indigo">{m.role_label}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
