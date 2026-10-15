import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, Check, ChevronRight } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { Spinner } from '../../components/Spinner'
import { operationsApi } from '../../services/api/operations'
import type { AppNotification } from '../../types/operations'

function getNotificationTarget(orgId: string, n: AppNotification): string {
  const buildingId = n.metadata?.building_id
  const unitId = n.metadata?.unit_id

  if (buildingId) {
    if (n.notification_type === 'expense') {
      return unitId
        ? `/organizations/${orgId}/buildings/${buildingId}/units/${unitId}`
        : `/organizations/${orgId}/buildings/${buildingId}/expenses`
    }
    if (n.notification_type === 'billing' || n.notification_type === 'payment') {
      return `/organizations/${orgId}/buildings/${buildingId}/billing`
    }
    if (n.notification_type === 'maintenance') {
      return `/organizations/${orgId}/buildings/${buildingId}/operations`
    }
    return `/organizations/${orgId}/buildings/${buildingId}`
  }

  return `/organizations/${orgId}/buildings`
}

export function ActivityLogsPage() {
  const { id: orgId } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const notificationsQuery = useQuery({
    queryKey: ['org-notifications', orgId],
    queryFn: () => operationsApi.listNotifications(orgId!),
    enabled: Boolean(orgId),
  })

  const markReadMutation = useMutation({
    mutationFn: (notifId: number) => operationsApi.markNotificationRead(orgId!, notifId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['org-notifications', orgId] })
    },
  })

  if (notificationsQuery.isLoading) {
    return <Spinner label="Loading notifications..." />
  }

  const notifications = notificationsQuery.data ?? []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
        <p className="mt-1 text-sm text-slate-500">
          Stay updated on work orders, billing, and building notifications.
        </p>
      </div>

      <Card title={`Notifications (${notifications.length})`} actions={<Bell className="h-4 w-4 text-slate-400" />}>
        {notifications.length === 0 ? (
          <p className="py-4 text-center text-sm text-slate-500">No notifications yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {notifications.map((n) => {
              const targetUrl = orgId ? getNotificationTarget(orgId, n) : null

              const handleOpen = () => {
                if (!n.read) {
                  markReadMutation.mutate(n.id)
                }
                if (targetUrl) {
                  navigate(targetUrl)
                }
              }

              return (
                <li
                  key={n.id}
                  onClick={handleOpen}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleOpen()
                    }
                  }}
                  className="-mx-2 flex cursor-pointer items-center justify-between gap-4 rounded-lg px-2 py-3 transition hover:bg-slate-50"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                      {!n.read && <Badge variant="indigo">Unread</Badge>}
                    </div>
                    <p className="text-xs text-slate-600">{n.body}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {!n.read && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={(e) => {
                          e.stopPropagation()
                          markReadMutation.mutate(n.id)
                        }}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Mark Read
                      </Button>
                    )}
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </div>
  )
}
