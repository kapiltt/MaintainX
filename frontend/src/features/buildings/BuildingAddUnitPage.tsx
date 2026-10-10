import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { Input } from '../../components/Input'
import { Select } from '../../components/Select'
import { Spinner } from '../../components/Spinner'
import { buildingsApi } from '../../services/api/buildings'
import { OCCUPANCY_STATUSES, UNIT_TYPES } from '../../types/building'
import { extractApiErrorMessage } from '../../utils/error'
import { createUnitSchema, type CreateUnitFormValues } from './schemas'

export function BuildingAddUnitPage() {
  const { id: orgId, buildingId } = useParams<{ id: string; buildingId: string }>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const preselectedFloorId = searchParams.get('floorId') || ''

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

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateUnitFormValues>({
    resolver: zodResolver(createUnitSchema),
    defaultValues: {
      unit_number: '',
      unit_type: 'flat',
      area_sqft: '1000.00',
      occupants_count: 1,
      occupancy_status: 'occupied',
      billable: true,
      floor_id: preselectedFloorId,
      wing_id: '',
      region_id: '',
    },
  })

  const createMutation = useMutation({
    mutationFn: (values: CreateUnitFormValues) =>
      buildingsApi.createUnit(orgId!, buildingId!, {
        unit_number: values.unit_number,
        unit_type: values.unit_type,
        area_sqft: values.area_sqft,
        occupants_count: values.occupants_count ?? 1,
        occupancy_status: values.occupancy_status,
        billable: values.billable,
        floor_id: values.floor_id ? Number(values.floor_id) : null,
        wing_id: values.wing_id ? Number(values.wing_id) : null,
        region_id: values.region_id ? Number(values.region_id) : null,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['building-units', orgId, buildingId] })
      await queryClient.invalidateQueries({ queryKey: ['building', orgId, buildingId] })
      navigate(`/organizations/${orgId}/buildings/${buildingId}`)
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err, 'Failed to create unit.')),
  })

  if (buildingQuery.isLoading || structureQuery.isLoading) {
    return <Spinner label="Loading building details..." />
  }

  const structure = structureQuery.data ?? { regions: [], wings: [], floors: [] }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Add Unit / Facility — {buildingQuery.data?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create flats, apartments, rooms, offices, shops, halls, parking bays, or common facilities.
          </p>
        </div>

        <Link to={`/organizations/${orgId}/buildings/${buildingId}`}>
          <Button variant="secondary">
            <ArrowLeft className="h-4 w-4" />
            Back to Building
          </Button>
        </Link>
      </div>

      {errorMsg && <Alert variant="error">{errorMsg}</Alert>}

      <Card title="Unit / Space Details">
        <form
          onSubmit={handleSubmit((values) => {
            setErrorMsg(null)
            createMutation.mutate(values)
          })}
          noValidate
          className="space-y-5"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Input
              label="Unit / Space Number"
              placeholder="e.g. 101, G-01, B-P01"
              error={errors.unit_number?.message}
              {...register('unit_number')}
            />
            <Select label="Unit Type" options={UNIT_TYPES} {...register('unit_type')} />
            <Input
              label="Area (sq.ft)"
              placeholder="1200.00"
              error={errors.area_sqft?.message}
              {...register('area_sqft')}
            />
            <Input
              label="Persons / Occupants"
              type="number"
              min={0}
              error={errors.occupants_count?.message}
              {...register('occupants_count', { valueAsNumber: true })}
            />
            <Select label="Occupancy" options={OCCUPANCY_STATUSES} {...register('occupancy_status')} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Select
              label="Floor (optional)"
              options={[
                { value: '', label: 'None' },
                ...structure.floors.map((f) => ({ value: String(f.id), label: `${f.name} (#${f.floor_number})` })),
              ]}
              {...register('floor_id')}
            />
            <Select
              label="Wing (optional)"
              options={[
                { value: '', label: 'None' },
                ...structure.wings.map((w) => ({ value: String(w.id), label: w.name })),
              ]}
              {...register('wing_id')}
            />
            <Select
              label="Region (optional)"
              options={[
                { value: '', label: 'None' },
                ...structure.regions.map((r) => ({ value: String(r.id), label: r.name })),
              ]}
              {...register('region_id')}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" className="rounded border-slate-300" {...register('billable')} />
              Billable for expense allocations &amp; invoices
            </label>

            <div className="flex gap-2">
              <Link to={`/organizations/${orgId}/buildings/${buildingId}`}>
                <Button type="button" variant="secondary">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" isLoading={createMutation.isPending}>
                Create Unit / Space
              </Button>
            </div>
          </div>
        </form>
      </Card>
    </div>
  )
}
