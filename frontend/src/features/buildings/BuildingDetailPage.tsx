import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Building2, Layers, MapPin, Pencil, Plus, Shield, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Alert } from '../../components/Alert'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { Input } from '../../components/Input'
import { Pagination } from '../../components/Pagination'
import { Select } from '../../components/Select'
import { Spinner } from '../../components/Spinner'
import { useAuth } from '../../hooks/useAuth'
import { buildingsApi } from '../../services/api/buildings'
import { BUILDING_TYPES, UNIT_TYPES, type BuildingStatus, type BuildingType } from '../../types/building'
import { extractApiErrorMessage } from '../../utils/error'

export function BuildingDetailPage() {
  const { id: orgId, buildingId } = useParams<{ id: string; buildingId: string }>()
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const [unitTypeFilter, setUnitTypeFilter] = useState<string>('')
  const [floorFilter, setFloorFilter] = useState<string>('')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [editingBuilding, setEditingBuilding] = useState(false)
  const [buildingForm, setBuildingForm] = useState<{
    name: string
    code: string
    building_type: BuildingType
    status: BuildingStatus
    address_line_1: string
    city: string
    state: string
    postal_code: string
    country: string
  }>({
    name: '',
    code: '',
    building_type: 'residential',
    status: 'active',
    address_line_1: '',
    city: '',
    state: '',
    postal_code: '',
    country: '',
  })
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const buildingQuery = useQuery({
    queryKey: ['building', orgId, buildingId],
    queryFn: () => buildingsApi.get(orgId!, buildingId!),
    enabled: Boolean(orgId && buildingId),
  })

  const structureQuery = useQuery({
    queryKey: ['building-structure', orgId, buildingId],
    queryFn: () => buildingsApi.getStructure(orgId!, buildingId!),
    enabled: Boolean(orgId && buildingId),
  })

  const unitsQuery = useQuery({
    queryKey: ['building-units', orgId, buildingId, unitTypeFilter, floorFilter],
    queryFn: () =>
      buildingsApi.listUnits(orgId!, buildingId!, {
        unitType: unitTypeFilter || undefined,
        floorId: floorFilter || undefined,
      }),
    enabled: Boolean(orgId && buildingId),
  })

  const effectiveRole = buildingQuery.data?.effective_user_role
  const canManage = Boolean(user?.super_admin || effectiveRole === 'building_admin')
  const canViewExpenses = Boolean(
    user?.super_admin || ['building_admin', 'treasurer', 'owner', 'viewer'].includes(effectiveRole || ''),
  )
  const canViewBilling = Boolean(
    user?.super_admin || ['building_admin', 'treasurer', 'owner', 'tenant', 'viewer'].includes(effectiveRole || ''),
  )
  const canViewStructureAndRoles = Boolean(
    user?.super_admin || ['building_admin', 'treasurer', 'viewer'].includes(effectiveRole || ''),
  )

  const deleteUnitMutation = useMutation({
    mutationFn: (unitId: number) => buildingsApi.deleteUnit(orgId!, buildingId!, unitId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['building-units', orgId, buildingId] })
      await queryClient.invalidateQueries({ queryKey: ['building', orgId, buildingId] })
    },
  })

  const updateBuildingMutation = useMutation({
    mutationFn: () => buildingsApi.update(orgId!, buildingId!, buildingForm),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['building', orgId, buildingId] })
      await queryClient.invalidateQueries({ queryKey: ['buildings', orgId] })
      setEditingBuilding(false)
      setFeedback({ type: 'success', text: 'Building details updated.' })
    },
    onError: (err) => setFeedback({ type: 'error', text: extractApiErrorMessage(err) }),
  })

  if (buildingQuery.isLoading) return <Spinner label="Loading building..." />
  if (buildingQuery.isError) {
    return <Alert variant="error">{extractApiErrorMessage(buildingQuery.error, 'Unable to load building.')}</Alert>
  }

  const building = buildingQuery.data!
  const structure = structureQuery.data ?? { regions: [], wings: [], floors: [] }
  const units = unitsQuery.data ?? []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">{building.name}</h1>
            <Badge variant="slate">{building.code}</Badge>
            <Badge variant="indigo">{building.effective_user_role_label}</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Total Area: <span className="font-medium text-slate-700">{building.total_area_sqft} sq.ft</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canManage && (
            <Link to={`/organizations/${orgId}/buildings/${buildingId}/units/new`}>
              <Button>
                <Plus className="h-4 w-4" />
                Add Unit / Facility
              </Button>
            </Link>
          )}
          {canViewStructureAndRoles && (
            <>
              <Link to={`/organizations/${orgId}/buildings/${buildingId}/structure`}>
                <Button variant="secondary">
                  <Layers className="h-4 w-4" />
                  Floors, Wings &amp; Regions
                </Button>
              </Link>
              <Link to={`/organizations/${orgId}/buildings/${buildingId}/roles`}>
                <Button variant="secondary">
                  <Shield className="h-4 w-4" />
                  Building Roles
                </Button>
              </Link>
            </>
          )}
          {canViewExpenses && (
            <Link to={`/organizations/${orgId}/buildings/${buildingId}/expenses`}>
              <Button variant="secondary">Manage Expenses</Button>
            </Link>
          )}
          {canViewBilling && (
            <Link to={`/organizations/${orgId}/buildings/${buildingId}/billing`}>
              <Button variant="secondary">Billing &amp; Payments</Button>
            </Link>
          )}
          <Link to={`/organizations/${orgId}/buildings/${buildingId}/operations`}>
            <Button variant="secondary">Reports &amp; Work Orders</Button>
          </Link>
          <Link to={`/organizations/${orgId}/buildings`}>
            <Button variant="ghost">All Buildings</Button>
          </Link>
        </div>
      </div>

      {feedback && <Alert variant={feedback.type}>{feedback.text}</Alert>}

      <Card
        title="Building Details"
        actions={
          canManage && !editingBuilding ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setBuildingForm({
                  name: building.name,
                  code: building.code,
                  building_type: building.building_type,
                  status: building.status,
                  address_line_1: building.address_line_1 || '',
                  city: building.city || '',
                  state: building.state || '',
                  postal_code: building.postal_code || '',
                  country: building.country || '',
                })
                setEditingBuilding(true)
              }}
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Building
            </Button>
          ) : undefined
        }
      >
        {editingBuilding ? (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              updateBuildingMutation.mutate()
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <Input
                label="Name"
                value={buildingForm.name}
                onChange={(e) => setBuildingForm((p) => ({ ...p, name: e.target.value }))}
              />
              <Input
                label="Code"
                value={buildingForm.code}
                onChange={(e) => setBuildingForm((p) => ({ ...p, code: e.target.value }))}
              />
              <Select
                label="Type"
                options={BUILDING_TYPES}
                value={buildingForm.building_type}
                onChange={(e) => setBuildingForm((p) => ({ ...p, building_type: e.target.value as BuildingType }))}
              />
              <Select
                label="Status"
                options={[
                  { value: 'active', label: 'Active' },
                  { value: 'under_maintenance', label: 'Under Maintenance' },
                  { value: 'inactive', label: 'Inactive' },
                ]}
                value={buildingForm.status}
                onChange={(e) => setBuildingForm((p) => ({ ...p, status: e.target.value as BuildingStatus }))}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <Input
                label="Address"
                value={buildingForm.address_line_1}
                onChange={(e) => setBuildingForm((p) => ({ ...p, address_line_1: e.target.value }))}
              />
              <Input
                label="City"
                value={buildingForm.city}
                onChange={(e) => setBuildingForm((p) => ({ ...p, city: e.target.value }))}
              />
              <Input
                label="State"
                value={buildingForm.state}
                onChange={(e) => setBuildingForm((p) => ({ ...p, state: e.target.value }))}
              />
              <Input
                label="Postal Code"
                value={buildingForm.postal_code}
                onChange={(e) => setBuildingForm((p) => ({ ...p, postal_code: e.target.value }))}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setEditingBuilding(false)}>
                Cancel
              </Button>
              <Button type="submit" isLoading={updateBuildingMutation.isPending}>
                Save Building
              </Button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">Type &amp; Status</p>
              <div className="mt-1 flex items-center gap-2">
                <Building2 className="h-4 w-4 text-slate-400" />
                <span className="text-sm font-medium capitalize text-slate-900">
                  {building.building_type.replace('_', ' ')}
                </span>
                <Badge variant={building.status === 'active' ? 'green' : 'amber'}>
                  {building.status.replace('_', ' ')}
                </Badge>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium uppercase text-slate-500">Address</p>
              <p className="mt-1 flex items-start gap-1.5 text-sm text-slate-700">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <span>
                  {[building.address_line_1, building.city, building.state, building.postal_code, building.country]
                    .filter(Boolean)
                    .join(', ') || 'No address recorded'}
                </span>
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase text-slate-500">Structure</p>
              <p className="mt-1 text-sm text-slate-800">
                {structure.floors.length} Floors · {structure.wings.length} Wings · {structure.regions.length} Regions
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase text-slate-500">Spaces &amp; Area</p>
              <p className="mt-1 text-sm text-slate-800">
                {units.length} Units · <span className="font-mono">{building.total_area_sqft}</span> sq.ft
              </p>
            </div>
          </div>
        )}
      </Card>

      <Card
        title={`Units & Spaces (${units.length})`}
        actions={
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filter by floor"
              value={floorFilter}
              onChange={(e) => {
                setFloorFilter(e.target.value)
                setCurrentPage(1)
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700"
            >
              <option value="">All floors</option>
              {structure.floors.map((f) => (
                <option key={f.id} value={String(f.id)}>
                  {f.name} (#{f.floor_number})
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by unit type"
              value={unitTypeFilter}
              onChange={(e) => {
                setUnitTypeFilter(e.target.value)
                setCurrentPage(1)
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700"
            >
              <option value="">All types</option>
              {UNIT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        }
      >
        {unitsQuery.isLoading ? (
          <Spinner label="Loading units..." />
        ) : units.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">No units registered yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-4">Unit / Space</th>
                  <th className="py-3 pr-4">Type</th>
                  <th className="py-3 pr-4">Floor / Location</th>
                  <th className="py-3 pr-4">Area (sq.ft)</th>
                  <th className="py-3 pr-4">Persons</th>
                  <th className="py-3 pr-4">Occupancy</th>
                  <th className="py-3 pr-4">Billable</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {units
                  .slice(
                    (Math.min(currentPage, Math.max(1, Math.ceil(units.length / pageSize))) - 1) * pageSize,
                    Math.min(currentPage, Math.max(1, Math.ceil(units.length / pageSize))) * pageSize,
                  )
                  .map((unit) => (
                  <tr key={unit.id}>
                    <td className="py-3 pr-4 font-medium text-indigo-600 hover:text-indigo-500">
                      <Link to={`/organizations/${orgId}/buildings/${buildingId}/units/${unit.id}`}>
                        {unit.unit_number}
                      </Link>
                    </td>
                    <td className="py-3 pr-4 capitalize text-slate-600">{unit.unit_type.replace('_', ' ')}</td>
                    <td className="py-3 pr-4 text-xs text-slate-600">
                      {[unit.floor_name, unit.wing_name, unit.region_name].filter(Boolean).join(' · ') || '—'}
                    </td>
                    <td className="py-3 pr-4 font-mono text-slate-800">{unit.area_sqft}</td>
                    <td className="py-3 pr-4 text-slate-700">{unit.occupants_count ?? 1}</td>
                    <td className="py-3 pr-4">
                      <Badge variant={unit.occupancy_status === 'occupied' ? 'green' : 'amber'}>
                        {unit.occupancy_status.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4">{unit.billable ? 'Yes' : 'No'}</td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link to={`/organizations/${orgId}/buildings/${buildingId}/units/${unit.id}`}>
                          <Button variant="secondary" size="sm">
                            View
                          </Button>
                        </Link>
                        {canManage && (
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Delete unit ${unit.unit_number}`}
                            onClick={() => deleteUnitMutation.mutate(unit.id)}
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <Pagination
              currentPage={currentPage}
              totalItems={units.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={(newSize) => {
                setPageSize(newSize)
                setCurrentPage(1)
              }}
            />
          </div>
        )}
      </Card>
    </div>
  )
}
