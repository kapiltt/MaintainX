import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Building2, MapPin, Plus } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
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
import { BUILDING_TYPES } from '../../types/building'
import { extractApiErrorMessage } from '../../utils/error'
import { createBuildingSchema, type CreateBuildingFormValues } from './schemas'

export function BuildingsListPage() {
  const { id: orgId } = useParams<{ id: string }>()
  const { user, selectedOrganization } = useAuth()
  const queryClient = useQueryClient()
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const canCreate = Boolean(
    user?.super_admin || selectedOrganization?.current_user_role === 'building_admin',
  )

  const {
    data: buildings = [],
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['buildings', orgId],
    queryFn: () => buildingsApi.list(orgId!),
    enabled: Boolean(orgId),
  })

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateBuildingFormValues>({
    resolver: zodResolver(createBuildingSchema),
    defaultValues: { name: '', code: '', building_type: 'residential', city: '', address_line_1: '' },
  })

  const createMutation = useMutation({
    mutationFn: (values: CreateBuildingFormValues) =>
      buildingsApi.create(orgId!, {
        name: values.name,
        code: values.code || undefined,
        building_type: values.building_type,
        city: values.city || undefined,
        address_line_1: values.address_line_1 || undefined,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['buildings', orgId] })
      reset()
      setShowCreateForm(false)
    },
    onError: (err) => {
      setServerError(extractApiErrorMessage(err, 'Failed to create building.'))
    },
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Buildings</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage properties, floors, wings, regions, and units in your organization.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/organizations">
            <Button variant="secondary">
              <ArrowLeft className="h-4 w-4" />
              Back to Organizations
            </Button>
          </Link>
          {canCreate && (
            <Button onClick={() => setShowCreateForm((prev) => !prev)}>
              <Plus className="h-4 w-4" />
              Add Building
            </Button>
          )}
        </div>
      </div>

      {showCreateForm && (
        <Card title="New Building" description="Register a building under this organization.">
          <form
            onSubmit={handleSubmit((values) => {
              setServerError(null)
              createMutation.mutate(values)
            })}
            noValidate
            className="space-y-4"
          >
            {serverError && <Alert variant="error">{serverError}</Alert>}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input
                label="Building Name"
                placeholder="e.g. Skyline Tower A"
                error={errors.name?.message}
                {...register('name')}
              />
              <Input
                label="Code (optional)"
                placeholder="e.g. SKY-A"
                error={errors.code?.message}
                {...register('code')}
              />
              <Select
                label="Building Type"
                options={BUILDING_TYPES}
                error={errors.building_type?.message}
                {...register('building_type')}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Address"
                placeholder="100 Main Street"
                error={errors.address_line_1?.message}
                {...register('address_line_1')}
              />
              <Input label="City" placeholder="Austin" error={errors.city?.message} {...register('city')} />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setShowCreateForm(false)}>
                Cancel
              </Button>
              <Button type="submit" isLoading={createMutation.isPending}>
                Create Building
              </Button>
            </div>
          </form>
        </Card>
      )}

      {isLoading && <Spinner label="Loading buildings..." />}
      {isError && <Alert variant="error">{extractApiErrorMessage(error, 'Failed to load buildings.')}</Alert>}

      {!isLoading && !isError && buildings.length === 0 && (
        <Card>
          <div className="py-8 text-center">
            <Building2 className="mx-auto h-10 w-10 text-slate-400" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">No buildings yet</h2>
            <p className="mt-1 text-sm text-slate-500">
              Add your first building to configure floors, wings, regions, and units.
            </p>
          </div>
        </Card>
      )}

      {!isLoading && !isError && buildings.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {buildings.map((building) => (
            <Card key={building.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">{building.name}</h3>
                  <p className="text-xs font-medium text-slate-500">Code: {building.code}</p>
                </div>
                <Badge variant={building.status === 'active' ? 'green' : 'amber'}>{building.status}</Badge>
              </div>

              <div className="mt-3 space-y-1 text-xs text-slate-600">
                <p>Type: {building.building_type.replace('_', ' ')}</p>
                <p>Total Billable/Unit Area: {building.total_area_sqft} sq.ft</p>
                {building.city && (
                  <p className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {building.city}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <Badge variant="indigo">{building.effective_user_role_label || 'Member'}</Badge>
                <Link to={`/organizations/${orgId}/buildings/${building.id}`}>
                  <Button size="sm">Manage Building</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
