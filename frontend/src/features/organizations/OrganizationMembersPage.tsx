import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { ArrowLeft, Check, Pencil, UserPlus, X } from 'lucide-react'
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
import { ORGANIZATION_ROLES, type OrganizationRole } from '../../types/organization'
import { extractApiErrorMessage } from '../../utils/error'
import { addMemberSchema, type AddMemberFormValues } from '../authentication/schemas'

export function OrganizationMembersPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [editingMemberId, setEditingMemberId] = useState<number | null>(null)
  const [editForm, setEditForm] = useState<{
    role: OrganizationRole
    status: 'active' | 'invited' | 'suspended'
  }>({ role: 'tenant', status: 'active' })

  const orgQuery = useQuery({
    queryKey: ['organization', id],
    queryFn: () => organizationsApi.get(id!),
    enabled: Boolean(id),
  })

  const membersQuery = useQuery({
    queryKey: ['organization-members', id],
    queryFn: () => organizationsApi.listMembers(id!),
    enabled: Boolean(id),
    retry: false,
  })

  useEffect(() => {
    const err = orgQuery.error || membersQuery.error
    if (err && axios.isAxiosError(err) && err.response?.status === 403) {
      navigate('/access-denied', { replace: true })
    }
  }, [orgQuery.error, membersQuery.error, navigate])

  const canManageMembers = Boolean(
    user?.super_admin || orgQuery.data?.current_user_role === 'building_admin',
  )

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddMemberFormValues>({
    resolver: zodResolver(addMemberSchema),
    defaultValues: { email: '', role: 'tenant' },
  })

  const addMemberMutation = useMutation({
    mutationFn: (values: AddMemberFormValues) => organizationsApi.addMember(id!, values),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['organization-members', id] })
      reset()
      setFeedback({ type: 'success', text: 'Member added to organization.' })
    },
    onError: (err) => {
      setFeedback({ type: 'error', text: extractApiErrorMessage(err, 'Failed to add member.') })
    },
  })

  const updateMemberMutation = useMutation({
    mutationFn: ({
      membershipId,
      role,
      status,
    }: {
      membershipId: number
      role: OrganizationRole
      status: 'active' | 'invited' | 'suspended'
    }) => organizationsApi.updateMember(id!, membershipId, { role, status }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['organization-members', id] })
      setEditingMemberId(null)
      setFeedback({ type: 'success', text: 'Member role and status updated.' })
    },
    onError: (err) => {
      setFeedback({ type: 'error', text: extractApiErrorMessage(err, 'Failed to update member.') })
    },
  })

  if (orgQuery.isLoading || membersQuery.isLoading) {
    return <Spinner label="Loading organization members..." />
  }

  if (membersQuery.isError) {
    return (
      <Alert variant="error">
        {extractApiErrorMessage(membersQuery.error, 'Unable to load organization members.')}
      </Alert>
    )
  }

  const members = membersQuery.data ?? []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {orgQuery.data?.name} — Members
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage organization-specific roles and access.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/organizations">
            <Button variant="secondary">
              <ArrowLeft className="h-4 w-4" />
              Back to Organizations
            </Button>
          </Link>
          <Link to={`/organizations/${id}`}>
            <Button variant="ghost">Org Profile</Button>
          </Link>
        </div>
      </div>

      {feedback && <Alert variant={feedback.type}>{feedback.text}</Alert>}

      {canManageMembers && (
        <Card title="Add Member" description="Assign an existing registered user to this organization.">
          <form
            onSubmit={handleSubmit((values) => {
              setFeedback(null)
              addMemberMutation.mutate(values)
            })}
            noValidate
            className="grid grid-cols-1 items-end gap-4 sm:grid-cols-3"
          >
            <Input
              label="User Email"
              type="email"
              placeholder="member@company.com"
              error={errors.email?.message}
              {...register('email')}
            />
            <Select
              label="Role"
              options={ORGANIZATION_ROLES}
              error={errors.role?.message}
              {...register('role')}
            />
            <Button type="submit" isLoading={addMemberMutation.isPending}>
              <UserPlus className="h-4 w-4" />
              Add Member
            </Button>
          </form>
        </Card>
      )}

      <Card title={`Members (${members.length})`}>
        {members.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">No members found in this organization.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-4">Name</th>
                  <th className="py-3 pr-4">Email</th>
                  <th className="py-3 pr-4">Role</th>
                  <th className="py-3 pr-4">Status</th>
                  {canManageMembers && <th className="py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.map((member) => {
                  const isEditing = editingMemberId === member.id
                  return (
                    <tr key={member.id}>
                      <td className="py-3 pr-4 font-medium text-slate-900">{member.user.full_name}</td>
                      <td className="py-3 pr-4 text-slate-600">{member.user.email}</td>
                      <td className="py-3 pr-4">
                        {isEditing ? (
                          <select
                            aria-label={`Edit role for ${member.user.full_name}`}
                            value={editForm.role}
                            onChange={(e) =>
                              setEditForm((p) => ({ ...p, role: e.target.value as OrganizationRole }))
                            }
                            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                          >
                            {ORGANIZATION_ROLES.map((roleOpt) => (
                              <option key={roleOpt.value} value={roleOpt.value}>
                                {roleOpt.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <Badge variant="indigo">{member.role_label}</Badge>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        {isEditing ? (
                          <select
                            aria-label={`Edit status for ${member.user.full_name}`}
                            value={editForm.status}
                            onChange={(e) =>
                              setEditForm((p) => ({
                                ...p,
                                status: e.target.value as 'active' | 'invited' | 'suspended',
                              }))
                            }
                            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                          >
                            <option value="active">active</option>
                            <option value="invited">invited</option>
                            <option value="suspended">suspended</option>
                          </select>
                        ) : (
                          <Badge variant={member.status === 'active' ? 'green' : 'amber'}>{member.status}</Badge>
                        )}
                      </td>
                      {canManageMembers && (
                        <td className="py-3 text-right">
                          {isEditing ? (
                            <div className="inline-flex gap-1.5">
                              <Button
                                size="sm"
                                isLoading={updateMemberMutation.isPending}
                                onClick={() => {
                                  setFeedback(null)
                                  updateMemberMutation.mutate({
                                    membershipId: member.id,
                                    role: editForm.role,
                                    status: editForm.status,
                                  })
                                }}
                                aria-label={`Save ${member.user.full_name}`}
                              >
                                <Check className="h-3.5 w-3.5" />
                                Save
                              </Button>
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => setEditingMemberId(null)}
                                aria-label={`Cancel editing ${member.user.full_name}`}
                              >
                                <X className="h-3.5 w-3.5" />
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => {
                                setEditingMemberId(member.id)
                                setEditForm({ role: member.role, status: member.status })
                              }}
                              aria-label={`Edit ${member.user.full_name}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                          )}
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
