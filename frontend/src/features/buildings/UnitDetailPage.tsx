import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Building2, Pencil, Receipt, UserCheck } from 'lucide-react'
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
import { organizationsApi } from '../../services/api/organizations'
import {
  OCCUPANCY_STATUSES,
  UNIT_TYPES,
  type OccupancyStatus,
  type UnitType,
} from '../../types/building'
import { extractApiErrorMessage } from '../../utils/error'

export function UnitDetailPage() {
  const { id: orgId, buildingId, unitId } = useParams<{
    id: string
    buildingId: string
    unitId: string
  }>()
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const [editing, setEditing] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [form, setForm] = useState<{
    unit_number: string
    unit_type: UnitType
    area_sqft: string
    occupants_count: number
    occupancy_status: OccupancyStatus
    billable: boolean
    floor_id: string
    wing_id: string
    region_id: string
    owner_user_id: string
    tenant_user_id: string
    description: string
  }>({
    unit_number: '',
    unit_type: 'apartment',
    area_sqft: '0',
    occupants_count: 1,
    occupancy_status: 'occupied',
    billable: true,
    floor_id: '',
    wing_id: '',
    region_id: '',
    owner_user_id: '',
    tenant_user_id: '',
    description: '',
  })

  const buildingQuery = useQuery({
    queryKey: ['building', orgId, buildingId],
    queryFn: () => buildingsApi.get(orgId!, buildingId!),
    enabled: Boolean(orgId && buildingId),
  })

  const unitQuery = useQuery({
    queryKey: ['unit', orgId, buildingId, unitId],
    queryFn: () => buildingsApi.getUnit(orgId!, buildingId!, unitId!),
    enabled: Boolean(orgId && buildingId && unitId),
  })

  const structureQuery = useQuery({
    queryKey: ['building-structure', orgId, buildingId],
    queryFn: () => buildingsApi.getStructure(orgId!, buildingId!),
    enabled: Boolean(orgId && buildingId),
  })

  const orgMembersQuery = useQuery({
    queryKey: ['organization-members', orgId],
    queryFn: () => organizationsApi.listMembers(orgId!),
    enabled: Boolean(orgId),
    retry: false,
  })

  const canManage = Boolean(
    user?.super_admin || buildingQuery.data?.effective_user_role === 'building_admin',
  )

  const updateMutation = useMutation({
    mutationFn: () =>
      buildingsApi.updateUnit(orgId!, buildingId!, unitId!, {
        unit_number: form.unit_number,
        unit_type: form.unit_type,
        area_sqft: form.area_sqft,
        occupants_count: form.occupants_count,
        occupancy_status: form.occupancy_status,
        billable: form.billable,
        floor_id: form.floor_id ? Number(form.floor_id) : null,
        wing_id: form.wing_id ? Number(form.wing_id) : null,
        region_id: form.region_id ? Number(form.region_id) : null,
        owner_user_id: form.owner_user_id ? Number(form.owner_user_id) : null,
        tenant_user_id: form.tenant_user_id ? Number(form.tenant_user_id) : null,
        description: form.description || undefined,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['unit', orgId, buildingId, unitId] })
      await queryClient.invalidateQueries({ queryKey: ['building-units', orgId, buildingId] })
      await queryClient.invalidateQueries({ queryKey: ['building', orgId, buildingId] })
      setEditing(false)
      setFeedback({ type: 'success', text: 'Unit / Space updated successfully.' })
    },
    onError: (err) => setFeedback({ type: 'error', text: extractApiErrorMessage(err) }),
  })

  if (unitQuery.isLoading || buildingQuery.isLoading) {
    return <Spinner label="Loading unit details..." />
  }

  if (unitQuery.isError) {
    return <Alert variant="error">{extractApiErrorMessage(unitQuery.error, 'Unable to load unit.')}</Alert>
  }

  const unit = unitQuery.data!
  const building = buildingQuery.data!
  const structure = structureQuery.data ?? { regions: [], wings: [], floors: [] }
  const members = orgMembersQuery.data ?? []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">
              {unit.unit_number}
            </h1>
            <Badge variant="indigo">{unit.unit_type.replace('_', ' ')}</Badge>
            <Badge variant={unit.occupancy_status === 'occupied' ? 'green' : 'amber'}>
              {unit.occupancy_status.replace('_', ' ')}
            </Badge>
            <Badge variant={unit.billable ? 'slate' : 'amber'}>
              {unit.billable ? 'Billable' : 'Non-billable'}
            </Badge>
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
            <Building2 className="h-4 w-4 text-slate-400" />
            {building.name} ({building.code})
          </p>
        </div>

        <div className="flex gap-2">
          <Link to={`/organizations/${orgId}/buildings/${buildingId}`}>
            <Button variant="secondary">
              <ArrowLeft className="h-4 w-4" />
              Back to Building
            </Button>
          </Link>
          {canManage && !editing && (
            <Button
              onClick={() => {
                setForm({
                  unit_number: unit.unit_number,
                  unit_type: unit.unit_type,
                  area_sqft: unit.area_sqft,
                  occupants_count: unit.occupants_count ?? 1,
                  occupancy_status: unit.occupancy_status,
                  billable: unit.billable,
                  floor_id: unit.floor_id ? String(unit.floor_id) : '',
                  wing_id: unit.wing_id ? String(unit.wing_id) : '',
                  region_id: unit.region_id ? String(unit.region_id) : '',
                  owner_user_id: unit.owner_user_id ? String(unit.owner_user_id) : '',
                  tenant_user_id: unit.tenant_user_id ? String(unit.tenant_user_id) : '',
                  description: unit.description || '',
                })
                setEditing(true)
              }}
            >
              <Pencil className="h-4 w-4" />
              Edit Unit / Space
            </Button>
          )}
        </div>
      </div>

      {feedback && <Alert variant={feedback.type}>{feedback.text}</Alert>}

      {editing ? (
        <Card title="Edit Unit / Space">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              updateMutation.mutate()
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-5">
              <Input
                label="Unit / Space Number"
                value={form.unit_number}
                onChange={(e) => setForm((p) => ({ ...p, unit_number: e.target.value }))}
              />
              <Select
                label="Type"
                options={UNIT_TYPES}
                value={form.unit_type}
                onChange={(e) => setForm((p) => ({ ...p, unit_type: e.target.value as UnitType }))}
              />
              <Input
                label="Area (sq.ft)"
                value={form.area_sqft}
                onChange={(e) => setForm((p) => ({ ...p, area_sqft: e.target.value }))}
              />
              <Input
                label="Persons / Occupants"
                type="number"
                min={0}
                value={String(form.occupants_count)}
                onChange={(e) => setForm((p) => ({ ...p, occupants_count: Number(e.target.value) || 0 }))}
              />
              <Select
                label="Occupancy"
                options={OCCUPANCY_STATUSES}
                value={form.occupancy_status}
                onChange={(e) => setForm((p) => ({ ...p, occupancy_status: e.target.value as OccupancyStatus }))}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Select
                label="Floor"
                value={form.floor_id}
                onChange={(e) => setForm((p) => ({ ...p, floor_id: e.target.value }))}
                options={[
                  { value: '', label: 'None' },
                  ...structure.floors.map((f) => ({ value: String(f.id), label: `${f.name} (#${f.floor_number})` })),
                ]}
              />
              <Select
                label="Wing"
                value={form.wing_id}
                onChange={(e) => setForm((p) => ({ ...p, wing_id: e.target.value }))}
                options={[
                  { value: '', label: 'None' },
                  ...structure.wings.map((w) => ({ value: String(w.id), label: w.name })),
                ]}
              />
              <Select
                label="Region"
                value={form.region_id}
                onChange={(e) => setForm((p) => ({ ...p, region_id: e.target.value }))}
                options={[
                  { value: '', label: 'None' },
                  ...structure.regions.map((r) => ({ value: String(r.id), label: r.name })),
                ]}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Assigned Owner"
                value={form.owner_user_id}
                onChange={(e) => setForm((p) => ({ ...p, owner_user_id: e.target.value }))}
                options={[
                  { value: '', label: 'Unassigned' },
                  ...members.map((m) => ({ value: String(m.user_id), label: `${m.user.full_name} (${m.user.email})` })),
                ]}
              />
              <Select
                label="Assigned Tenant"
                value={form.tenant_user_id}
                onChange={(e) => setForm((p) => ({ ...p, tenant_user_id: e.target.value }))}
                options={[
                  { value: '', label: 'Unassigned' },
                  ...members.map((m) => ({ value: String(m.user_id), label: `${m.user.full_name} (${m.user.email})` })),
                ]}
              />
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.billable}
                  onChange={(e) => setForm((p) => ({ ...p, billable: e.target.checked }))}
                  className="rounded border-slate-300"
                />
                Billable for expense allocations &amp; invoices
              </label>

              <div className="flex gap-2">
                <Button type="button" variant="secondary" onClick={() => setEditing(false)}>
                  Cancel
                </Button>
                <Button type="submit" isLoading={updateMutation.isPending}>
                  Save Changes
                </Button>
              </div>
            </div>
          </form>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card title="Location &amp; Specifications">
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs font-medium uppercase text-slate-500">Floor</dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {unit.floor_name ? `${unit.floor_name} (#${unit.floor_number})` : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase text-slate-500">Wing</dt>
                <dd className="mt-1 font-medium text-slate-900">{unit.wing_name || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase text-slate-500">Region</dt>
                <dd className="mt-1 font-medium text-slate-900">{unit.region_name || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase text-slate-500">Area</dt>
                <dd className="mt-1 font-mono font-medium text-slate-900">{unit.area_sqft} sq.ft</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase text-slate-500">Persons / Occupants</dt>
                <dd className="mt-1 font-medium text-slate-900">{unit.occupants_count ?? 1}</dd>
              </div>
            </dl>
          </Card>

          <Card title="Assigned Residents / Contacts" actions={<UserCheck className="h-4 w-4 text-slate-400" />}>
            <dl className="space-y-4 text-sm">
              <div>
                <dt className="text-xs font-medium uppercase text-slate-500">Owner</dt>
                <dd className="mt-1 text-slate-900">
                  {unit.owner_user ? `${unit.owner_user.full_name} (${unit.owner_user.email})` : 'Unassigned'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase text-slate-500">Tenant</dt>
                <dd className="mt-1 text-slate-900">
                  {unit.tenant_user ? `${unit.tenant_user.full_name} (${unit.tenant_user.email})` : 'Unassigned'}
                </dd>
              </div>
            </dl>
          </Card>

          <Card
            title={`Expense Details (${unit.expense_allocations?.length ?? 0})`}
            description="Published building expenses allocated to this unit or space."
            className="md:col-span-2"
            actions={
              <div className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-slate-400" />
                <Badge variant="indigo">
                  Total Allocated: {unit.currency || unit.expense_allocations?.[0]?.currency || 'INR'}{' '}
                  {unit.total_allocated_expenses ?? '0.00'}
                </Badge>
              </div>
            }
          >
            {!unit.expense_allocations || unit.expense_allocations.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                No published expenses have been allocated to this unit yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead>
                    <tr className="text-left text-xs font-semibold uppercase text-slate-500">
                      <th className="py-2 pr-4">Expense</th>
                      <th className="py-2 pr-4">Category</th>
                      <th className="py-2 pr-4">Date</th>
                      <th className="py-2 pr-4">Method</th>
                      <th className="py-2 pr-4">Share %</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2 text-right">Unit Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {unit.expense_allocations.map((alloc) => (
                      <tr key={alloc.id}>
                        <td className="py-2.5 pr-4 font-medium text-slate-900">{alloc.expense_title}</td>
                        <td className="py-2.5 pr-4 text-slate-600">{alloc.category_name}</td>
                        <td className="py-2.5 pr-4 text-slate-600">{alloc.expense_date}</td>
                        <td className="py-2.5 pr-4 capitalize text-slate-600">
                          {alloc.allocation_method.replace('_', ' ')}
                        </td>
                        <td className="py-2.5 pr-4">{alloc.share_percentage}%</td>
                        <td className="py-2.5 pr-4">
                          {alloc.included ? (
                            <Badge variant="green">Included</Badge>
                          ) : (
                            <div className="flex flex-col gap-0.5">
                              <Badge variant="amber">Excluded</Badge>
                              {alloc.exclusion_reason && (
                                <span className="text-xs text-slate-500">{alloc.exclusion_reason}</span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 text-right font-mono font-semibold text-slate-900">
                          {alloc.currency} {alloc.amount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  )
}
