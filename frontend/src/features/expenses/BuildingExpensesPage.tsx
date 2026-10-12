import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Eye, Pencil, Plus, Receipt, RotateCcw, Send, X } from 'lucide-react'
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
import { billingApi } from '../../services/api/billing'
import { expensesApi } from '../../services/api/expenses'
import { ALLOCATION_METHODS, type AllocationMethod, type AllocationPreview, type Expense } from '../../types/expense'
import { extractApiErrorMessage } from '../../utils/error'

export function BuildingExpensesPage() {
  const { id: orgId, buildingId } = useParams<{ id: string; buildingId: string }>()
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const [showForm, setShowForm] = useState(false)
  const [editingDraftId, setEditingDraftId] = useState<number | null>(null)
  const [editingMetadataExpense, setEditingMetadataExpense] = useState<Expense | null>(null)
  const [metadataForm, setMetadataForm] = useState({
    title: '',
    description: '',
    receipt_reference: '',
    receipt_url: '',
  })
  const [newCategoryName, setNewCategoryName] = useState('')
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [preview, setPreview] = useState<AllocationPreview | null>(null)
  const [selectedExpenseId, setSelectedExpenseId] = useState<number | null>(null)
  const [snapshotPage, setSnapshotPage] = useState(1)
  const [snapshotPageSize, setSnapshotPageSize] = useState(10)

  const [form, setForm] = useState({
    expense_category_id: '',
    title: '',
    description: '',
    amount: '1000.00',
    expense_date: new Date().toISOString().slice(0, 10),
    allocation_method: 'equal' as AllocationMethod,
    receipt_reference: '',
    receipt_url: '',
  })
  const [selectedExcludeUnitIds, setSelectedExcludeUnitIds] = useState<number[]>([])
  const [exclusionReason, setExclusionReason] = useState('')
  const [excludedList, setExcludedList] = useState<{ unit_id: number; reason: string }[]>([])
  const [selectedPersonExcludeUnitIds, setSelectedPersonExcludeUnitIds] = useState<number[]>([])
  const [personExclusionCount, setPersonExclusionCount] = useState('1')
  const [personExclusionReason, setPersonExclusionReason] = useState('')
  const [personExclusions, setPersonExclusions] = useState<
    { unit_id: number; excluded_persons: number; reason: string }[]
  >([])
  const [selectedFloorIds, setSelectedFloorIds] = useState<number[]>([])
  const [selectedRegionIds, setSelectedRegionIds] = useState<number[]>([])
  const [selectedUnitIds, setSelectedUnitIds] = useState<number[]>([])
  const [percentages, setPercentages] = useState<Record<string, string>>({})
  const [usages, setUsages] = useState<Record<string, string>>({})

  const buildingQuery = useQuery({
    queryKey: ['building', orgId, buildingId],
    queryFn: () => buildingsApi.get(orgId!, buildingId!),
    enabled: Boolean(orgId && buildingId),
  })

  const categoriesQuery = useQuery({
    queryKey: ['expense-categories', orgId],
    queryFn: () => expensesApi.listCategories(orgId!),
    enabled: Boolean(orgId),
  })

  const unitsQuery = useQuery({
    queryKey: ['building-units', orgId, buildingId],
    queryFn: () => buildingsApi.listUnits(orgId!, buildingId!),
    enabled: Boolean(orgId && buildingId),
  })

  const structureQuery = useQuery({
    queryKey: ['building-structure', orgId, buildingId],
    queryFn: () => buildingsApi.getStructure(orgId!, buildingId!),
    enabled: Boolean(orgId && buildingId),
  })

  const expensesQuery = useQuery({
    queryKey: ['building-expenses', orgId, buildingId],
    queryFn: () => expensesApi.list(orgId!, buildingId!),
    enabled: Boolean(orgId && buildingId),
  })

  const selectedExpenseQuery = useQuery({
    queryKey: ['expense-detail', orgId, buildingId, selectedExpenseId],
    queryFn: () => expensesApi.get(orgId!, buildingId!, selectedExpenseId!),
    enabled: Boolean(orgId && buildingId && selectedExpenseId),
  })

  const role = buildingQuery.data?.effective_user_role
  const canManage = Boolean(user?.super_admin || role === 'building_admin' || role === 'treasurer')

  const createCategoryMutation = useMutation({
    mutationFn: () => expensesApi.createCategory(orgId!, { name: newCategoryName }),
    onSuccess: async (cat) => {
      await queryClient.invalidateQueries({ queryKey: ['expense-categories', orgId] })
      setForm((p) => ({ ...p, expense_category_id: String(cat.id) }))
      setNewCategoryName('')
    },
    onError: (err) => setFeedback({ type: 'error', text: extractApiErrorMessage(err) }),
  })

  const buildAllocationConfig = () => ({
    excluded_units: excludedList,
    ...(form.allocation_method === 'person_based' ? { person_exclusions: personExclusions } : {}),
    ...(form.allocation_method === 'floor_based' ? { floor_ids: selectedFloorIds } : {}),
    ...(form.allocation_method === 'region_based' ? { region_ids: selectedRegionIds } : {}),
    ...(form.allocation_method === 'selected_units' ? { unit_ids: selectedUnitIds } : {}),
    ...(form.allocation_method === 'custom_percentage' ? { percentages } : {}),
    ...(form.allocation_method === 'usage_based' ? { usages } : {}),
  })

  const previewMutation = useMutation({
    mutationFn: () =>
      expensesApi.preview(orgId!, buildingId!, {
        amount: form.amount,
        allocation_method: form.allocation_method,
        allocation_config: buildAllocationConfig(),
      }),
    onSuccess: (data) => {
      setPreview(data)
      setFeedback(null)
    },
    onError: (err) => setFeedback({ type: 'error', text: extractApiErrorMessage(err) }),
  })

  const createExpenseMutation = useMutation({
    mutationFn: () => {
      const payload = {
        expense_category_id: Number(form.expense_category_id),
        title: form.title,
        description: form.description || undefined,
        amount: form.amount,
        expense_date: form.expense_date,
        allocation_method: form.allocation_method,
        allocation_config: buildAllocationConfig(),
        receipt_reference: form.receipt_reference || undefined,
        receipt_url: form.receipt_url || undefined,
      }
      return editingDraftId
        ? expensesApi.update(orgId!, buildingId!, editingDraftId, payload)
        : expensesApi.create(orgId!, buildingId!, payload)
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['building-expenses', orgId, buildingId] })
      setShowForm(false)
      setEditingDraftId(null)
      setPreview(null)
      setExcludedList([])
      setPersonExclusions([])
      setSelectedFloorIds([])
      setSelectedRegionIds([])
      setSelectedUnitIds([])
      setPercentages({})
      setUsages({})
      setFeedback({
        type: 'success',
        text: editingDraftId
          ? 'Draft expense updated. Preview and publish when ready.'
          : 'Draft expense created. Publish it to lock allocation snapshots.',
      })
    },
    onError: (err) => setFeedback({ type: 'error', text: extractApiErrorMessage(err) }),
  })

  const updateMetadataMutation = useMutation({
    mutationFn: () =>
      expensesApi.update(orgId!, buildingId!, editingMetadataExpense!.id, {
        title: metadataForm.title,
        description: metadataForm.description,
        receipt_reference: metadataForm.receipt_reference,
        receipt_url: metadataForm.receipt_url,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['building-expenses', orgId, buildingId] })
      setEditingMetadataExpense(null)
      setFeedback({ type: 'success', text: 'Expense details updated.' })
    },
    onError: (err) => setFeedback({ type: 'error', text: extractApiErrorMessage(err) }),
  })

  const reviseMutation = useMutation({
    mutationFn: (expenseId: number) => expensesApi.revise(orgId!, buildingId!, expenseId),
    onSuccess: async (newDraft) => {
      await queryClient.invalidateQueries({ queryKey: ['building-expenses', orgId, buildingId] })
      setEditingDraftId(newDraft.id)
      setForm({
        expense_category_id: String(newDraft.expense_category_id),
        title: newDraft.title,
        description: newDraft.description || '',
        amount: newDraft.amount,
        expense_date: newDraft.expense_date,
        allocation_method: newDraft.allocation_method,
        receipt_reference: newDraft.receipt_reference || '',
        receipt_url: newDraft.receipt_url || '',
      })
      const excluded = Array.isArray(newDraft.allocation_config?.excluded_units)
        ? (newDraft.allocation_config.excluded_units as { unit_id: number; reason: string }[])
        : []
      setExcludedList(excluded)
      const pExclusions = Array.isArray(newDraft.allocation_config?.person_exclusions)
        ? (newDraft.allocation_config.person_exclusions as {
            unit_id: number
            excluded_persons: number
            reason: string
          }[])
        : []
      setPersonExclusions(pExclusions)
      setShowForm(true)
      setPreview(null)
      setFeedback({
        type: 'success',
        text: 'Created a new draft revision. Update amount/method/exclusions, preview, and publish.',
      })
    },
    onError: (err) => setFeedback({ type: 'error', text: extractApiErrorMessage(err) }),
  })

  const publishMutation = useMutation({
    mutationFn: (expenseId: number) => expensesApi.publish(orgId!, buildingId!, expenseId),
    onSuccess: async (published) => {
      await queryClient.invalidateQueries({ queryKey: ['building-expenses', orgId, buildingId] })
      setSelectedExpenseId(published.id)
      setFeedback({ type: 'success', text: 'Expense published and allocation snapshot locked.' })
    },
    onError: (err) => setFeedback({ type: 'error', text: extractApiErrorMessage(err) }),
  })

  const generateInvoicesMutation = useMutation({
    mutationFn: (expenseId: number) =>
      billingApi.generateFromExpense(orgId!, buildingId!, {
        expense_id: expenseId,
        billing_type: 'one_time',
      }),
    onSuccess: async (invoices) => {
      await queryClient.invalidateQueries({ queryKey: ['building-invoices', orgId, buildingId] })
      setFeedback({
        type: 'success',
        text: `Generated ${invoices.length} invoice(s) from the published expense.`,
      })
    },
    onError: (err) => setFeedback({ type: 'error', text: extractApiErrorMessage(err) }),
  })

  if (buildingQuery.isLoading || expensesQuery.isLoading) {
    return <Spinner label="Loading building expenses..." />
  }

  const categories = categoriesQuery.data ?? []
  const units = unitsQuery.data ?? []
  const structure = structureQuery.data ?? { regions: [], wings: [], floors: [] }
  const expenses = expensesQuery.data ?? []

  const totalPercentage = Object.values(percentages).reduce((sum, val) => sum + (Number(val) || 0), 0)
  const totalUsage = Object.values(usages).reduce((sum, val) => sum + (Number(val) || 0), 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {buildingQuery.data?.name} — Expenses &amp; Allocations
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Record expenses, preview unit allocations with exclusions, and publish immutable snapshots.
          </p>
        </div>

        <div className="flex gap-2">
          <Link to={`/organizations/${orgId}/buildings/${buildingId}`}>
            <Button variant="secondary">Back to Building</Button>
          </Link>
          {canManage && (
            <Button
              onClick={() => {
                setEditingDraftId(null)
                setShowForm((prev) => !prev)
              }}
            >
              <Plus className="h-4 w-4" />
              New Expense
            </Button>
          )}
        </div>
      </div>

      {feedback && <Alert variant={feedback.type}>{feedback.text}</Alert>}

      {editingMetadataExpense && canManage && (
        <Card
          title={`Edit Details — ${editingMetadataExpense.title}`}
          description="Non-financial metadata can be updated safely. Use 'Revise as Draft' to change amounts or allocations."
        >
          <form
            onSubmit={(e) => {
              e.preventDefault()
              updateMetadataMutation.mutate()
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Title"
                value={metadataForm.title}
                onChange={(e) => setMetadataForm((p) => ({ ...p, title: e.target.value }))}
              />
              <Input
                label="Receipt Reference"
                value={metadataForm.receipt_reference}
                onChange={(e) => setMetadataForm((p) => ({ ...p, receipt_reference: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Description"
                value={metadataForm.description}
                onChange={(e) => setMetadataForm((p) => ({ ...p, description: e.target.value }))}
              />
              <Input
                label="Receipt URL"
                value={metadataForm.receipt_url}
                onChange={(e) => setMetadataForm((p) => ({ ...p, receipt_url: e.target.value }))}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setEditingMetadataExpense(null)}>
                Cancel
              </Button>
              <Button type="submit" isLoading={updateMetadataMutation.isPending}>
                Save Details
              </Button>
            </div>
          </form>
        </Card>
      )}

      {showForm && canManage && (
        <Card title={editingDraftId ? 'Edit Draft Expense & Preview Allocation' : 'Create Expense & Preview Allocation'}>
          <div className="space-y-4">
            <div className="flex flex-wrap items-end gap-2 rounded-lg bg-slate-50 p-3">
              <Input
                label="Quick-add Category"
                placeholder="e.g. Utilities"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                isLoading={createCategoryMutation.isPending}
                onClick={() => newCategoryName.trim() && createCategoryMutation.mutate()}
              >
                Add Category
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Select
                label="Category"
                value={form.expense_category_id}
                onChange={(e) => setForm((p) => ({ ...p, expense_category_id: e.target.value }))}
                options={[
                  { value: '', label: 'Select category...' },
                  ...categories.map((c) => ({ value: String(c.id), label: c.name })),
                ]}
              />
              <Input
                label="Title"
                placeholder="Monthly Water Bill"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              />
              <Input
                label="Amount (INR)"
                placeholder="1000.00"
                value={form.amount}
                onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input
                label="Expense Date"
                type="date"
                value={form.expense_date}
                onChange={(e) => setForm((p) => ({ ...p, expense_date: e.target.value }))}
              />
              <Select
                label="Allocation Method"
                options={ALLOCATION_METHODS}
                value={form.allocation_method}
                onChange={(e) => setForm((p) => ({ ...p, allocation_method: e.target.value as AllocationMethod }))}
              />
              <Input
                label="Receipt Reference"
                placeholder="INV-2026-001"
                value={form.receipt_reference}
                onChange={(e) => setForm((p) => ({ ...p, receipt_reference: e.target.value }))}
              />
            </div>

            {form.allocation_method === 'floor_based' && (
              <div className="space-y-2 rounded-lg border border-slate-200 p-3">
                <p className="text-sm font-medium text-slate-700">Select Floors to Include</p>
                <div className="flex flex-wrap gap-2">
                  {structure.floors.map((f) => {
                    const checked = selectedFloorIds.includes(f.id)
                    return (
                      <label
                        key={f.id}
                        className={`flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs ${
                          checked ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-700'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setSelectedFloorIds((prev) =>
                              e.target.checked ? [...prev, f.id] : prev.filter((id) => id !== f.id),
                            )
                          }
                        />
                        {f.name} (#{f.floor_number})
                      </label>
                    )
                  })}
                </div>
              </div>
            )}

            {form.allocation_method === 'region_based' && (
              <div className="space-y-2 rounded-lg border border-slate-200 p-3">
                <p className="text-sm font-medium text-slate-700">Select Regions to Include</p>
                {structure.regions.length === 0 ? (
                  <p className="text-xs text-slate-500">No regions configured for this building.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {structure.regions.map((r) => {
                      const checked = selectedRegionIds.includes(r.id)
                      return (
                        <label
                          key={r.id}
                          className={`flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs ${
                            checked
                              ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                              : 'border-slate-200 text-slate-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setSelectedRegionIds((prev) =>
                                e.target.checked ? [...prev, r.id] : prev.filter((id) => id !== r.id),
                              )
                            }
                          />
                          {r.name} ({r.code})
                        </label>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {form.allocation_method === 'selected_units' && (
              <div className="space-y-2 rounded-lg border border-slate-200 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-700">Select Units to Include</span>
                  <div className="flex gap-2 text-xs">
                    <button
                      type="button"
                      className="font-medium text-indigo-600"
                      onClick={() => setSelectedUnitIds(units.filter((u) => u.billable).map((u) => u.id))}
                    >
                      Select Billable
                    </button>
                    <button type="button" className="text-slate-500" onClick={() => setSelectedUnitIds([])}>
                      Clear
                    </button>
                  </div>
                </div>
                <div className="grid max-h-36 grid-cols-2 gap-2 overflow-y-auto rounded-md border border-slate-100 bg-slate-50 p-2 sm:grid-cols-4 md:grid-cols-6">
                  {units.map((u) => {
                    const checked = selectedUnitIds.includes(u.id)
                    return (
                      <label
                        key={u.id}
                        className={`flex cursor-pointer items-center gap-1.5 rounded px-2 py-1 text-xs ${
                          checked ? 'bg-indigo-50 font-medium text-indigo-700' : 'text-slate-700'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setSelectedUnitIds((prev) =>
                              e.target.checked ? [...prev, u.id] : prev.filter((id) => id !== u.id),
                            )
                          }
                        />
                        {u.unit_number}
                      </label>
                    )
                  })}
                </div>
              </div>
            )}

            {form.allocation_method === 'custom_percentage' && (
              <div className="space-y-3 rounded-lg border border-slate-200 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-slate-700">
                    Custom Percentage per Unit (must sum to 100.00%)
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge variant={Math.abs(totalPercentage - 100) < 0.01 ? 'green' : 'amber'}>
                      Total: {totalPercentage.toFixed(2)}% / 100.00%
                    </Badge>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        const billable = units.filter((u) => u.billable)
                        if (billable.length === 0) return
                        const base = Math.floor((10000 / billable.length)) / 100
                        const next: Record<string, string> = {}
                        billable.forEach((u, idx) => {
                          if (idx === billable.length - 1) {
                            const used = base * (billable.length - 1)
                            next[String(u.id)] = (100 - used).toFixed(2)
                          } else {
                            next[String(u.id)] = base.toFixed(2)
                          }
                        })
                        setPercentages(next)
                      }}
                    >
                      Auto-Split Equally
                    </Button>
                  </div>
                </div>
                <div className="grid max-h-48 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2 md:grid-cols-3">
                  {units.map((u) => (
                    <div key={u.id} className="flex items-center justify-between gap-2 rounded border border-slate-100 px-2.5 py-1.5 text-xs">
                      <span className="font-medium text-slate-800">{u.unit_number}</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          max="100"
                          placeholder="0.00"
                          aria-label={`Percentage for ${u.unit_number}`}
                          value={percentages[String(u.id)] || ''}
                          onChange={(e) => setPercentages((p) => ({ ...p, [String(u.id)]: e.target.value }))}
                          className="w-20 rounded border border-slate-300 px-2 py-1 text-right font-mono text-xs"
                        />
                        <span className="text-slate-500">%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {form.allocation_method === 'usage_based' && (
              <div className="space-y-3 rounded-lg border border-slate-200 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-slate-700">
                    Usage Reading per Unit (kWh, liters, hours, etc.)
                  </span>
                  <Badge variant={totalUsage > 0 ? 'indigo' : 'amber'}>
                    Total Usage: {totalUsage.toFixed(2)}
                  </Badge>
                </div>
                <div className="grid max-h-48 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2 md:grid-cols-3">
                  {units.map((u) => (
                    <div key={u.id} className="flex items-center justify-between gap-2 rounded border border-slate-100 px-2.5 py-1.5 text-xs">
                      <span className="font-medium text-slate-800">{u.unit_number}</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0"
                        aria-label={`Usage for ${u.unit_number}`}
                        value={usages[String(u.id)] || ''}
                        onChange={(e) => setUsages((p) => ({ ...p, [String(u.id)]: e.target.value }))}
                        className="w-24 rounded border border-slate-300 px-2 py-1 text-right font-mono text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {form.allocation_method !== 'person_based' && (
              <div className="space-y-3 rounded-lg border border-slate-200 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-slate-700">
                  Exclude Units (optional — select one or more)
                </span>
                <div className="flex gap-2 text-xs">
                  <button
                    type="button"
                    className="font-medium text-indigo-600 hover:text-indigo-500"
                    onClick={() => setSelectedExcludeUnitIds(units.map((u) => u.id))}
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    className="font-medium text-slate-500 hover:text-slate-700"
                    onClick={() => setSelectedExcludeUnitIds([])}
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="grid max-h-36 grid-cols-2 gap-2 overflow-y-auto rounded-md border border-slate-100 bg-slate-50 p-2 sm:grid-cols-4 md:grid-cols-6">
                {units.map((u) => {
                  const checked = selectedExcludeUnitIds.includes(u.id)
                  return (
                    <label
                      key={u.id}
                      className={`flex cursor-pointer items-center gap-1.5 rounded px-2 py-1 text-xs ${
                        checked ? 'bg-indigo-50 font-medium text-indigo-700' : 'text-slate-700 hover:bg-white'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedExcludeUnitIds((prev) => [...prev, u.id])
                          } else {
                            setSelectedExcludeUnitIds((prev) => prev.filter((id) => id !== u.id))
                          }
                        }}
                        className="rounded border-slate-300"
                      />
                      <span className="truncate">{u.unit_number}</span>
                    </label>
                  )
                })}
              </div>

              <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <Input
                    label="Exclusion Reason"
                    placeholder="e.g. Unit under renovation / Vacant"
                    value={exclusionReason}
                    onChange={(e) => setExclusionReason(e.target.value)}
                  />
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={selectedExcludeUnitIds.length === 0 || !exclusionReason.trim()}
                  onClick={() => {
                    if (selectedExcludeUnitIds.length === 0 || !exclusionReason.trim()) return
                    const reason = exclusionReason.trim()
                    setExcludedList((prev) => [
                      ...prev.filter((item) => !selectedExcludeUnitIds.includes(item.unit_id)),
                      ...selectedExcludeUnitIds.map((uid) => ({ unit_id: uid, reason })),
                    ])
                    setSelectedExcludeUnitIds([])
                    setExclusionReason('')
                  }}
                >
                  Exclude Selected ({selectedExcludeUnitIds.length})
                </Button>
              </div>

              {excludedList.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {excludedList.map((item) => {
                    const unitLabel = units.find((u) => u.id === item.unit_id)?.unit_number || `#${item.unit_id}`
                    return (
                      <span
                        key={item.unit_id}
                        className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200"
                      >
                        {unitLabel}: {item.reason}
                        <button
                          type="button"
                          aria-label={`Remove exclusion for ${unitLabel}`}
                          onClick={() =>
                            setExcludedList((prev) => prev.filter((entry) => entry.unit_id !== item.unit_id))
                          }
                          className="rounded-full p-0.5 hover:bg-amber-200/60"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    )
                  })}
                </div>
              )}
              </div>
            )}

            {form.allocation_method === 'person_based' && (
              <div className="space-y-3 rounded-lg border border-indigo-200 bg-indigo-50/30 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-slate-800">
                    Person-Wise Exclusion (optional — select one or more units)
                  </span>
                  <div className="flex gap-2 text-xs">
                    <button
                      type="button"
                      className="font-medium text-indigo-600 hover:text-indigo-500"
                      onClick={() => setSelectedPersonExcludeUnitIds(units.map((u) => u.id))}
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      className="font-medium text-slate-500 hover:text-slate-700"
                      onClick={() => setSelectedPersonExcludeUnitIds([])}
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="grid max-h-36 grid-cols-2 gap-2 overflow-y-auto rounded-md border border-indigo-100 bg-white p-2 sm:grid-cols-3 md:grid-cols-4">
                  {units.map((u) => {
                    const checked = selectedPersonExcludeUnitIds.includes(u.id)
                    return (
                      <label
                        key={u.id}
                        className={`flex cursor-pointer items-center gap-1.5 rounded px-2 py-1 text-xs ${
                          checked ? 'bg-indigo-50 font-medium text-indigo-700' : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedPersonExcludeUnitIds((prev) => [...prev, u.id])
                            } else {
                              setSelectedPersonExcludeUnitIds((prev) => prev.filter((id) => id !== u.id))
                            }
                          }}
                          className="rounded border-slate-300"
                        />
                        <span className="truncate">
                          {u.unit_number} ({u.occupants_count ?? 1}p)
                        </span>
                      </label>
                    )
                  })}
                </div>

                <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-4">
                  <Input
                    label="Persons to Exclude"
                    type="number"
                    min={1}
                    value={personExclusionCount}
                    onChange={(e) => setPersonExclusionCount(e.target.value)}
                  />
                  <div className="sm:col-span-2">
                    <Input
                      label="Reason"
                      placeholder="e.g. 2 persons travelling"
                      value={personExclusionReason}
                      onChange={(e) => setPersonExclusionReason(e.target.value)}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={
                      selectedPersonExcludeUnitIds.length === 0 ||
                      Number(personExclusionCount) <= 0 ||
                      !personExclusionReason.trim()
                    }
                    onClick={() => {
                      const count = Number(personExclusionCount)
                      const reason = personExclusionReason.trim()
                      if (selectedPersonExcludeUnitIds.length === 0 || count <= 0 || !reason) return
                      setPersonExclusions((prev) => [
                        ...prev.filter((item) => !selectedPersonExcludeUnitIds.includes(item.unit_id)),
                        ...selectedPersonExcludeUnitIds.map((uid) => ({
                          unit_id: uid,
                          excluded_persons: count,
                          reason,
                        })),
                      ])
                      setSelectedPersonExcludeUnitIds([])
                      setPersonExclusionCount('1')
                      setPersonExclusionReason('')
                    }}
                  >
                    Exclude Persons ({selectedPersonExcludeUnitIds.length})
                  </Button>
                </div>

                {personExclusions.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {personExclusions.map((item) => {
                      const unitLabel = units.find((u) => u.id === item.unit_id)?.unit_number || `#${item.unit_id}`
                      return (
                        <span
                          key={item.unit_id}
                          className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-medium text-indigo-800"
                        >
                          {unitLabel}: -{item.excluded_persons} person(s) ({item.reason})
                          <button
                            type="button"
                            aria-label={`Remove person exclusion for ${unitLabel}`}
                            onClick={() =>
                              setPersonExclusions((prev) => prev.filter((entry) => entry.unit_id !== item.unit_id))
                            }
                            className="rounded-full p-0.5 hover:bg-indigo-200"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                isLoading={previewMutation.isPending}
                onClick={() => previewMutation.mutate()}
              >
                <Eye className="h-4 w-4" />
                Preview Allocation
              </Button>
              <Button
                type="button"
                isLoading={createExpenseMutation.isPending}
                onClick={() => createExpenseMutation.mutate()}
              >
                Save Draft Expense
              </Button>
            </div>

            {preview && (
              <div className="rounded-lg border border-indigo-200 bg-indigo-50/40 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">Allocation Preview</h3>
                  <div className="flex items-center gap-3 text-xs">
                    <span>Included: {preview.included_count}</span>
                    <span>Excluded: {preview.excluded_count}</span>
                    <Badge variant={preview.reconciled ? 'green' : 'red'}>
                      Total: {preview.allocated_total} / {preview.total_amount}
                    </Badge>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-xs">
                    <thead>
                      <tr className="text-left font-semibold uppercase text-slate-500">
                        <th className="py-2 pr-3">Unit</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2 pr-3">Share %</th>
                        <th className="py-2 pr-3">Amount</th>
                        <th className="py-2">Reason</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {preview.allocations.map((row) => (
                        <tr key={row.unit_id}>
                          <td className="py-1.5 pr-3 font-medium">{row.unit_number}</td>
                          <td className="py-1.5 pr-3">
                            <Badge variant={row.included ? 'green' : 'amber'}>
                              {row.included ? 'Included' : 'Excluded'}
                            </Badge>
                          </td>
                          <td className="py-1.5 pr-3">{row.share_percentage}%</td>
                          <td className="py-1.5 pr-3 font-mono">{row.amount}</td>
                          <td className="py-1.5 text-slate-500">{row.exclusion_reason || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </Card>
      )}

      <Card title={`Expenses (${expenses.length})`}>
        {expenses.length === 0 ? (
          <div className="py-8 text-center">
            <Receipt className="mx-auto h-10 w-10 text-slate-400" />
            <p className="mt-2 text-sm text-slate-500">No expenses recorded for this building yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-4">Title</th>
                  <th className="py-3 pr-4">Category</th>
                  <th className="py-3 pr-4">Date</th>
                  <th className="py-3 pr-4">Method</th>
                  <th className="py-3 pr-4">Amount</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expenses.map((exp) => (
                  <tr key={exp.id}>
                    <td className="py-3 pr-4 font-medium text-slate-900">{exp.title}</td>
                    <td className="py-3 pr-4 text-slate-600">{exp.category_name}</td>
                    <td className="py-3 pr-4 text-slate-600">{exp.expense_date}</td>
                    <td className="py-3 pr-4 capitalize text-slate-600">
                      {exp.allocation_method.replace('_', ' ')}
                    </td>
                    <td className="py-3 pr-4 font-mono text-slate-900">
                      {exp.currency} {exp.amount}
                    </td>
                    <td className="py-3 pr-4">
                      <Badge variant={exp.status === 'published' ? 'green' : 'amber'}>{exp.status}</Badge>
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {exp.status === 'draft' && canManage && (
                          <>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => {
                                setEditingDraftId(exp.id)
                                setForm({
                                  expense_category_id: String(exp.expense_category_id),
                                  title: exp.title,
                                  description: exp.description || '',
                                  amount: exp.amount,
                                  expense_date: exp.expense_date,
                                  allocation_method: exp.allocation_method,
                                  receipt_reference: exp.receipt_reference || '',
                                  receipt_url: exp.receipt_url || '',
                                })
                                const excluded = Array.isArray(exp.allocation_config?.excluded_units)
                                  ? (exp.allocation_config.excluded_units as { unit_id: number; reason: string }[])
                                  : []
                                setExcludedList(excluded)
                                setShowForm(true)
                                setPreview(null)
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              isLoading={publishMutation.isPending}
                              onClick={() => publishMutation.mutate(exp.id)}
                            >
                              <Send className="h-3.5 w-3.5" />
                              Publish
                            </Button>
                          </>
                        )}
                        {exp.status === 'published' && (
                          <>
                            {canManage && (
                              <>
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => {
                                    setEditingMetadataExpense(exp)
                                    setMetadataForm({
                                      title: exp.title,
                                      description: exp.description || '',
                                      receipt_reference: exp.receipt_reference || '',
                                      receipt_url: exp.receipt_url || '',
                                    })
                                  }}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  Edit Details
                                </Button>
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  isLoading={reviseMutation.isPending}
                                  onClick={() => reviseMutation.mutate(exp.id)}
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  Revise as Draft
                                </Button>
                                <Button
                                  size="sm"
                                  isLoading={generateInvoicesMutation.isPending}
                                  onClick={() => generateInvoicesMutation.mutate(exp.id)}
                                >
                                  <Receipt className="h-3.5 w-3.5" />
                                  Generate Invoices
                                </Button>
                              </>
                            )}
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => {
                                setSelectedExpenseId(exp.id)
                                setSnapshotPage(1)
                              }}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                              View Snapshot
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {selectedExpenseQuery.data?.allocations && (() => {
        const snapshotAllocations = selectedExpenseQuery.data.allocations
        const safeSnapshotPage = Math.min(
          snapshotPage,
          Math.max(1, Math.ceil(snapshotAllocations.length / snapshotPageSize)),
        )
        const paginatedAllocations = snapshotAllocations.slice(
          (safeSnapshotPage - 1) * snapshotPageSize,
          safeSnapshotPage * snapshotPageSize,
        )

        return (
          <Card title={`Published Snapshot — ${selectedExpenseQuery.data.title} (${snapshotAllocations.length})`}>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead>
                  <tr className="text-left text-xs font-semibold uppercase text-slate-500">
                    <th className="py-2 pr-4">Unit</th>
                    <th className="py-2 pr-4">Included</th>
                    <th className="py-2 pr-4">Share %</th>
                    <th className="py-2 pr-4">Amount</th>
                    <th className="py-2">Exclusion Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedAllocations.map((alloc) => (
                    <tr key={alloc.unit_id}>
                      <td className="py-2 pr-4 font-medium">{alloc.unit_number}</td>
                      <td className="py-2 pr-4">
                        <Badge variant={alloc.included ? 'green' : 'amber'}>
                          {alloc.included ? 'Included' : 'Excluded'}
                        </Badge>
                      </td>
                      <td className="py-2 pr-4">{alloc.share_percentage}%</td>
                      <td className="py-2 pr-4 font-mono">{alloc.amount}</td>
                      <td className="py-2 text-slate-500">{alloc.exclusion_reason || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              currentPage={safeSnapshotPage}
              totalItems={snapshotAllocations.length}
              pageSize={snapshotPageSize}
              onPageChange={setSnapshotPage}
              onPageSizeChange={(size) => {
                setSnapshotPageSize(size)
                setSnapshotPage(1)
              }}
            />
          </Card>
        )
      })()}
    </div>
  )
}
