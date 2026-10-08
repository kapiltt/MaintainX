import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Alert } from '../../components/Alert'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { Input } from '../../components/Input'
import { Select } from '../../components/Select'
import { Spinner } from '../../components/Spinner'
import { useAuth } from '../../hooks/useAuth'
import { organizationsApi } from '../../services/api/organizations'
import { extractApiErrorMessage } from '../../utils/error'
import { updateOrganizationSchema, type UpdateOrganizationFormValues } from '../authentication/schemas'

export function OrganizationProfilePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user, refreshMe } = useAuth()
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const {
    data: organization,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['organization', id],
    queryFn: () => organizationsApi.get(id!),
    enabled: Boolean(id),
  })

  useEffect(() => {
    if (isError && axios.isAxiosError(error) && error.response?.status === 403) {
      navigate('/access-denied', { replace: true })
    }
  }, [isError, error, navigate])

  const canEdit = Boolean(user?.super_admin || organization?.current_user_role === 'building_admin')

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UpdateOrganizationFormValues>({
    resolver: zodResolver(updateOrganizationSchema),
  })

  useEffect(() => {
    if (organization) {
      reset({
        name: organization.name,
        slug: organization.slug,
        status: organization.status,
      })
    }
  }, [organization, reset])

  const updateMutation = useMutation({
    mutationFn: (values: UpdateOrganizationFormValues) => organizationsApi.update(id!, values),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['organization', id] })
      await queryClient.invalidateQueries({ queryKey: ['organizations'] })
      await refreshMe()
      setFeedback({ type: 'success', text: 'Organization profile updated successfully.' })
    },
    onError: (err) => {
      setFeedback({ type: 'error', text: extractApiErrorMessage(err, 'Failed to update organization.') })
    },
  })

  if (isLoading) return <Spinner label="Loading organization profile..." />
  if (isError) {
    return <Alert variant="error">{extractApiErrorMessage(error, 'Unable to load organization.')}</Alert>
  }
  if (!organization) return null

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">{organization.name}</h1>
            <Badge variant={organization.status === 'active' ? 'green' : 'amber'}>{organization.status}</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Your role: <span className="font-medium text-slate-700">{organization.current_user_role_label}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/organizations">
            <Button variant="ghost">Back to Organizations</Button>
          </Link>
          <Link to={`/organizations/${organization.id}/buildings`}>
            <Button>Buildings</Button>
          </Link>
          <Link to={`/organizations/${organization.id}/members`}>
            <Button variant="secondary">Manage Members</Button>
          </Link>
        </div>
      </div>

      {feedback && <Alert variant={feedback.type}>{feedback.text}</Alert>}

      <Card
        title="Organization Profile"
        description={
          canEdit
            ? 'Update your organization details.'
            : 'Read-only view. Only Building Admins can modify organization settings.'
        }
      >
        <form
          onSubmit={handleSubmit((values) => {
            setFeedback(null)
            updateMutation.mutate(values)
          })}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Organization Name"
              disabled={!canEdit}
              error={errors.name?.message}
              {...register('name')}
            />
            <Input
              label="Slug"
              disabled={!canEdit}
              error={errors.slug?.message}
              {...register('slug')}
            />
          </div>

          <Select
            label="Status"
            disabled={!canEdit}
            options={[
              { value: 'active', label: 'Active' },
              { value: 'suspended', label: 'Suspended' },
              { value: 'archived', label: 'Archived' },
            ]}
            error={errors.status?.message}
            {...register('status')}
          />

          {canEdit && (
            <div className="flex justify-end">
              <Button type="submit" isLoading={updateMutation.isPending}>
                Save Changes
              </Button>
            </div>
          )}
        </form>
      </Card>
    </div>
  )
}
