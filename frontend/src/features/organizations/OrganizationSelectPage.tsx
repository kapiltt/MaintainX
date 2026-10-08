import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Building, Building2, CheckCircle2, Plus, Settings, Users } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { Alert } from '../../components/Alert'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { Input } from '../../components/Input'
import { Spinner } from '../../components/Spinner'
import { useAuth } from '../../hooks/useAuth'
import { organizationsApi } from '../../services/api/organizations'
import { extractApiErrorMessage } from '../../utils/error'
import { createOrganizationSchema, type CreateOrganizationFormValues } from '../authentication/schemas'

export function OrganizationSelectPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { selectedOrganization, selectOrganization, refreshMe } = useAuth()
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    data: organizations = [],
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['organizations'],
    queryFn: organizationsApi.list,
  })

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateOrganizationFormValues>({
    resolver: zodResolver(createOrganizationSchema),
    defaultValues: { name: '', slug: '' },
  })

  const createMutation = useMutation({
    mutationFn: organizationsApi.create,
    onSuccess: async (createdOrg) => {
      await queryClient.invalidateQueries({ queryKey: ['organizations'] })
      await refreshMe()
      selectOrganization(createdOrg.id)
      reset()
      setShowCreateForm(false)
      navigate('/dashboard')
    },
    onError: (err) => {
      setServerError(extractApiErrorMessage(err, 'Failed to create organization'))
    },
  })

  const handleSelect = (orgId: number) => {
    selectOrganization(orgId)
    navigate('/dashboard')
  }

  const onSubmit = (values: CreateOrganizationFormValues) => {
    setServerError(null)
    createMutation.mutate({
      name: values.name,
      slug: values.slug || undefined,
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Select an Organization</h1>
          <p className="mt-1 text-sm text-slate-500">
            Choose an active organization workspace or create a new one.
          </p>
        </div>

        <Button onClick={() => setShowCreateForm((prev) => !prev)}>
          <Plus className="h-4 w-4" />
          New Organization
        </Button>
      </div>

      {selectedOrganization && (
        <Card
          title={`Active Organization: ${selectedOrganization.name}`}
          description={`Your role: ${selectedOrganization.current_user_role_label || 'Member'}`}
        >
          <div className="flex flex-wrap gap-2">
            <Link to={`/organizations/${selectedOrganization.id}/buildings`}>
              <Button>
                <Building className="h-4 w-4" />
                Buildings
              </Button>
            </Link>
            <Link to={`/organizations/${selectedOrganization.id}`}>
              <Button variant="secondary">
                <Settings className="h-4 w-4" />
                Org Profile
              </Button>
            </Link>
            <Link to={`/organizations/${selectedOrganization.id}/members`}>
              <Button variant="secondary">
                <Users className="h-4 w-4" />
                Members
              </Button>
            </Link>
          </div>
        </Card>
      )}

      {showCreateForm && (
        <Card title="Create Organization" description="You will be assigned as Building Admin / Secretary.">
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            {serverError && <Alert variant="error">{serverError}</Alert>}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Organization Name"
                placeholder="e.g. Skyline Towers HOA"
                error={errors.name?.message}
                {...register('name')}
              />
              <Input
                label="Slug (optional)"
                placeholder="e.g. skyline-towers"
                hint="Auto-generated from name if left blank"
                error={errors.slug?.message}
                {...register('slug')}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setShowCreateForm(false)}>
                Cancel
              </Button>
              <Button type="submit" isLoading={createMutation.isPending}>
                Create Organization
              </Button>
            </div>
          </form>
        </Card>
      )}

      {isLoading && <Spinner label="Loading your organizations..." />}

      {isError && (
        <Alert variant="error">{extractApiErrorMessage(error, 'Failed to load organizations.')}</Alert>
      )}

      {!isLoading && !isError && organizations.length === 0 && (
        <Card>
          <div className="py-8 text-center">
            <Building2 className="mx-auto h-10 w-10 text-slate-400" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">No organizations yet</h2>
            <p className="mt-1 text-sm text-slate-500">
              Create your first organization or ask an administrator to invite you.
            </p>
            <div className="mt-4">
              <Button onClick={() => setShowCreateForm(true)}>Create Organization</Button>
            </div>
          </div>
        </Card>
      )}

      {!isLoading && !isError && organizations.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {organizations.map((org) => {
            const isSelected = selectedOrganization?.id === org.id
            return (
              <Card key={org.id} className={isSelected ? 'ring-2 ring-indigo-600' : ''}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">{org.name}</h3>
                    <p className="text-xs text-slate-500">/{org.slug}</p>
                  </div>
                  <Badge variant={org.status === 'active' ? 'green' : 'amber'}>{org.status}</Badge>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-500">Role: </span>
                    <Badge variant="indigo">{org.current_user_role_label || 'Member'}</Badge>
                  </div>

                  <Button
                    size="sm"
                    variant={isSelected ? 'secondary' : 'primary'}
                    onClick={() => handleSelect(org.id)}
                  >
                    {isSelected && <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600" />}
                    {isSelected ? 'Selected' : 'Select'}
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
