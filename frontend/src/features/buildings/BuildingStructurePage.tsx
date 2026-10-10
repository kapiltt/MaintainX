import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { Input } from '../../components/Input'
import { Select } from '../../components/Select'
import { Spinner } from '../../components/Spinner'
import { useAuth } from '../../hooks/useAuth'
import { buildingsApi } from '../../services/api/buildings'
import { extractApiErrorMessage } from '../../utils/error'

export function BuildingStructurePage() {
  const { id: orgId, buildingId } = useParams<{ id: string; buildingId: string }>()
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [regionForm, setRegionForm] = useState({ name: '', code: '' })
  const [wingForm, setWingForm] = useState({ name: '', code: '' })
  const [floorForm, setFloorForm] = useState({ name: '', floor_number: '1', wing_id: '' })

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

  const canManage = Boolean(
    user?.super_admin || buildingQuery.data?.effective_user_role === 'building_admin',
  )

  const createRegionMutation = useMutation({
    mutationFn: () => buildingsApi.createRegion(orgId!, buildingId!, regionForm),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['building-structure', orgId, buildingId] })
      setRegionForm({ name: '', code: '' })
      setFeedback({ type: 'success', text: 'Region added.' })
    },
    onError: (err) => setFeedback({ type: 'error', text: extractApiErrorMessage(err) }),
  })

  const createWingMutation = useMutation({
    mutationFn: () => buildingsApi.createWing(orgId!, buildingId!, wingForm),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['building-structure', orgId, buildingId] })
      setWingForm({ name: '', code: '' })
      setFeedback({ type: 'success', text: 'Wing added.' })
    },
    onError: (err) => setFeedback({ type: 'error', text: extractApiErrorMessage(err) }),
  })

  const createFloorMutation = useMutation({
    mutationFn: () =>
      buildingsApi.createFloor(orgId!, buildingId!, {
        name: floorForm.name,
        floor_number: Number(floorForm.floor_number),
        wing_id: floorForm.wing_id ? Number(floorForm.wing_id) : null,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['building-structure', orgId, buildingId] })
      setFloorForm({ name: '', floor_number: '1', wing_id: '' })
      setFeedback({ type: 'success', text: 'Floor added.' })
    },
    onError: (err) => setFeedback({ type: 'error', text: extractApiErrorMessage(err) }),
  })

  if (buildingQuery.isLoading || structureQuery.isLoading) {
    return <Spinner label="Loading building structure..." />
  }

  const structure = structureQuery.data ?? { regions: [], wings: [], floors: [] }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Floors, Wings &amp; Regions — {buildingQuery.data?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Configure building layout hierarchy and add spaces directly onto any floor.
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card title={`Regions (${structure.regions.length})`}>
          {canManage && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                createRegionMutation.mutate()
              }}
              className="mb-4 space-y-2"
            >
              <Input
                label="Region Name"
                placeholder="North Block"
                value={regionForm.name}
                onChange={(e) => setRegionForm((p) => ({ ...p, name: e.target.value }))}
              />
              <Input
                label="Code"
                placeholder="NB"
                value={regionForm.code}
                onChange={(e) => setRegionForm((p) => ({ ...p, code: e.target.value }))}
              />
              <Button type="submit" size="sm" isLoading={createRegionMutation.isPending}>
                Add Region
              </Button>
            </form>
          )}
          <ul className="divide-y divide-slate-100 text-sm">
            {structure.regions.map((r) => (
              <li key={r.id} className="flex items-center justify-between py-2">
                <span>
                  {r.name} <span className="text-xs text-slate-400">({r.code})</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title={`Wings (${structure.wings.length})`}>
          {canManage && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                createWingMutation.mutate()
              }}
              className="mb-4 space-y-2"
            >
              <Input
                label="Wing Name"
                placeholder="East Wing"
                value={wingForm.name}
                onChange={(e) => setWingForm((p) => ({ ...p, name: e.target.value }))}
              />
              <Input
                label="Code"
                placeholder="EW"
                value={wingForm.code}
                onChange={(e) => setWingForm((p) => ({ ...p, code: e.target.value }))}
              />
              <Button type="submit" size="sm" isLoading={createWingMutation.isPending}>
                Add Wing
              </Button>
            </form>
          )}
          <ul className="divide-y divide-slate-100 text-sm">
            {structure.wings.map((w) => (
              <li key={w.id} className="flex items-center justify-between py-2">
                <span>
                  {w.name} <span className="text-xs text-slate-400">({w.code})</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title={`Floors (${structure.floors.length})`}>
          {canManage && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                createFloorMutation.mutate()
              }}
              className="mb-4 space-y-2"
            >
              <Input
                label="Floor Name"
                placeholder="Floor 1"
                value={floorForm.name}
                onChange={(e) => setFloorForm((p) => ({ ...p, name: e.target.value }))}
              />
              <Input
                label="Floor Number"
                type="number"
                value={floorForm.floor_number}
                onChange={(e) => setFloorForm((p) => ({ ...p, floor_number: e.target.value }))}
              />
              <Select
                label="Wing (optional)"
                value={floorForm.wing_id}
                onChange={(e) => setFloorForm((p) => ({ ...p, wing_id: e.target.value }))}
                options={[
                  { value: '', label: 'Building-wide' },
                  ...structure.wings.map((w) => ({ value: String(w.id), label: w.name })),
                ]}
              />
              <Button type="submit" size="sm" isLoading={createFloorMutation.isPending}>
                Add Floor
              </Button>
            </form>
          )}
          <ul className="divide-y divide-slate-100 text-sm">
            {structure.floors.map((f) => (
              <li key={f.id} className="flex items-center justify-between py-2">
                <span>
                  {f.name} <span className="text-xs text-slate-400">(#{f.floor_number})</span>
                </span>
                {canManage && (
                  <Link to={`/organizations/${orgId}/buildings/${buildingId}/units/new?floorId=${f.id}`}>
                    <Button type="button" size="sm" variant="ghost">
                      + Add Space
                    </Button>
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  )
}
