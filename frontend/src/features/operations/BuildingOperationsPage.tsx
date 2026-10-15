import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BarChart3, Plus, Wrench } from 'lucide-react'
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
import { operationsApi } from '../../services/api/operations'
import { organizationsApi } from '../../services/api/organizations'
import {
  MAINTENANCE_CATEGORIES,
  MAINTENANCE_PRIORITIES,
  MAINTENANCE_STATUSES,
  type MaintenanceCategory,
  type MaintenancePriority,
  type MaintenanceStatus,
} from '../../types/operations'
import { extractApiErrorMessage } from '../../utils/error'

export function BuildingOperationsPage() {
  const { id: orgId, buildingId } = useParams<{ id: string; buildingId: string }>()
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const [showForm, setShowForm] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'general' as MaintenanceCategory,
    priority: 'medium' as MaintenancePriority,
    unit_id: '',
  })

  const buildingQuery = useQuery({
    queryKey: ['building', orgId, buildingId],
    queryFn: () => buildingsApi.get(orgId!, buildingId!),
    enabled: Boolean(orgId && buildingId),
  })

  const summaryQuery = useQuery({
    queryKey: ['building-financial-summary', orgId, buildingId],
    queryFn: () => operationsApi.getFinancialSummary(orgId!, buildingId!),
    enabled: Boolean(orgId && buildingId),
    retry: false,
  })

  const requestsQuery = useQuery({
    queryKey: ['building-maintenance', orgId, buildingId],
    queryFn: () => operationsApi.listMaintenanceRequests(orgId!, buildingId!),
    enabled: Boolean(orgId && buildingId),
  })

  const unitsQuery = useQuery({
    queryKey: ['building-units', orgId, buildingId],
    queryFn: () => buildingsApi.listUnits(orgId!, buildingId!),
    enabled: Boolean(orgId && buildingId),
  })

  const role = buildingQuery.data?.effective_user_role
  const canAssign = Boolean(user?.super_admin || role === 'building_admin')
  const canUpdateWorkOrder = Boolean(
    user?.super_admin || role === 'building_admin' || role === 'maintenance_staff',
  )

  const membersQuery = useQuery({
    queryKey: ['org-members', orgId],
    queryFn: () => organizationsApi.listMembers(orgId!),
    enabled: Boolean(orgId && canAssign),
  })

  const assignableStaff = (membersQuery.data ?? []).filter(
    (m) => m.status === 'active' && (m.role === 'building_admin' || m.role === 'maintenance_staff'),
  )

  const createMutation = useMutation({
    mutationFn: () =>
      operationsApi.createMaintenanceRequest(orgId!, buildingId!, {
        title: form.title,
        description: form.description,
        category: form.category,
        priority: form.priority,
        unit_id: form.unit_id ? Number(form.unit_id) : null,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['building-maintenance', orgId, buildingId] })
      setShowForm(false)
      setForm({ title: '', description: '', category: 'general', priority: 'medium', unit_id: '' })
      setFeedback({ type: 'success', text: 'Maintenance request submitted.' })
    },
    onError: (err) => setFeedback({ type: 'error', text: extractApiErrorMessage(err) }),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: MaintenanceStatus }) =>
      operationsApi.updateMaintenanceStatus(orgId!, buildingId!, id, { status }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['building-maintenance', orgId, buildingId] })
      setFeedback({ type: 'success', text: 'Work order status updated.' })
    },
    onError: (err) => setFeedback({ type: 'error', text: extractApiErrorMessage(err) }),
  })

  const assignMutation = useMutation({
    mutationFn: ({ id, userId }: { id: number; userId: number }) =>
      operationsApi.assignWorkOrder(orgId!, buildingId!, id, userId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['building-maintenance', orgId, buildingId] })
      setFeedback({ type: 'success', text: 'Work order assigned.' })
    },
    onError: (err) => setFeedback({ type: 'error', text: extractApiErrorMessage(err) }),
  })

  if (buildingQuery.isLoading || requestsQuery.isLoading) {
    return <Spinner label="Loading reports and work orders..." />
  }

  const summary = summaryQuery.data
  const requests = requestsQuery.data ?? []
  const units = unitsQuery.data ?? []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {buildingQuery.data?.name} — Reports &amp; Work Orders
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Financial performance summary and facility maintenance ticket tracking.
          </p>
        </div>

        <div className="flex gap-2">
          <Link to={`/organizations/${orgId}/buildings/${buildingId}`}>
            <Button variant="secondary">Back to Building</Button>
          </Link>
          <Button onClick={() => setShowForm((p) => !p)}>
            <Plus className="h-4 w-4" />
            New Work Order
          </Button>
        </div>
      </div>

      {feedback && <Alert variant={feedback.type}>{feedback.text}</Alert>}

      {summary && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <p className="text-xs font-medium uppercase text-slate-500">Published Expenses</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {summary.currency || 'INR'} {summary.total_published_expenses}
              </p>
            </Card>
            <Card>
              <p className="text-xs font-medium uppercase text-slate-500">Total Invoiced</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {summary.currency || 'INR'} {summary.total_invoiced}
              </p>
            </Card>
            <Card>
              <p className="text-xs font-medium uppercase text-slate-500">Total Collected</p>
              <p className="mt-1 text-2xl font-bold text-emerald-600">
                {summary.currency || 'INR'} {summary.total_collected}
              </p>
            </Card>
            <Card>
              <p className="text-xs font-medium uppercase text-slate-500">Outstanding / Overdue</p>
              <p className="mt-1 text-2xl font-bold text-amber-600">
                {summary.currency || 'INR'} {summary.total_outstanding}
              </p>
              <p className="text-xs text-red-600">
                Overdue: {summary.currency || 'INR'} {summary.overdue_amount}
              </p>
            </Card>
          </div>

          {summary.expenses_by_category.length > 0 && (
            <Card title="Expenses by Category" actions={<BarChart3 className="h-4 w-4 text-slate-400" />}>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {summary.expenses_by_category.map((cat) => (
                  <div key={cat.category_name} className="rounded-lg border border-slate-200 p-3">
                    <p className="text-xs text-slate-500">{cat.category_name}</p>
                    <p className="mt-1 font-mono text-base font-semibold text-slate-900">
                      {summary.currency || 'INR'} {cat.total_amount}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {showForm && (
        <Card title="Submit Maintenance Request">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              createMutation.mutate()
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input
                label="Title"
                placeholder="Leaking pipe in lobby"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              />
              <Select
                label="Category"
                options={MAINTENANCE_CATEGORIES}
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value as MaintenanceCategory }))}
              />
              <Select
                label="Priority"
                options={MAINTENANCE_PRIORITIES}
                value={form.priority}
                onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value as MaintenancePriority }))}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Unit (optional)"
                value={form.unit_id}
                onChange={(e) => setForm((p) => ({ ...p, unit_id: e.target.value }))}
                options={[
                  { value: '', label: 'Common Area / Building-wide' },
                  ...units.map((u) => ({ value: String(u.id), label: u.unit_number })),
                ]}
              />
              <Input
                label="Description"
                placeholder="Describe the issue..."
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button type="submit" isLoading={createMutation.isPending}>
                Submit Request
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card title={`Work Orders (${requests.length})`} actions={<Wrench className="h-4 w-4 text-slate-400" />}>
        {requests.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">No maintenance requests yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold uppercase text-slate-500">
                  <th className="py-3 pr-4">Ticket</th>
                  <th className="py-3 pr-4">Title</th>
                  <th className="py-3 pr-4">Unit</th>
                  <th className="py-3 pr-4">Priority</th>
                  <th className="py-3 pr-4">Assigned To</th>
                  <th className="py-3 pr-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((req) => (
                  <tr key={req.id}>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-900">{req.ticket_number}</td>
                    <td className="py-3 pr-4 font-medium">{req.title}</td>
                    <td className="py-3 pr-4 text-slate-600">{req.unit_number || 'Building-wide'}</td>
                    <td className="py-3 pr-4">
                      <Badge variant={req.priority === 'urgent' || req.priority === 'high' ? 'red' : 'slate'}>
                        {req.priority}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">
                      {canAssign ? (
                        <select
                          aria-label={`Assign ${req.ticket_number}`}
                          value={req.assigned_to_user_id ?? ''}
                          onChange={(e) => {
                            if (e.target.value) {
                              assignMutation.mutate({ id: req.id, userId: Number(e.target.value) })
                            }
                          }}
                          className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
                        >
                          <option value="">Unassigned</option>
                          {assignableStaff.map((m) => (
                            <option key={m.user_id} value={m.user_id}>
                              {m.user.full_name} ({m.role.replace('_', ' ')})
                            </option>
                          ))}
                        </select>
                      ) : (
                        req.assigned_to_name || 'Unassigned'
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      {canUpdateWorkOrder ? (
                        <select
                          aria-label={`Status for ${req.ticket_number}`}
                          value={req.status}
                          onChange={(e) =>
                            statusMutation.mutate({ id: req.id, status: e.target.value as MaintenanceStatus })
                          }
                          className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
                        >
                          {MAINTENANCE_STATUSES.map((s) => (
                            <option key={s.value} value={s.value}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <Badge variant="indigo">{req.status.replace('_', ' ')}</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
