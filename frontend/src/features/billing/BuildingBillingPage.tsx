import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, CreditCard, FileText, Plus, RotateCcw, X } from 'lucide-react'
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
import { billingApi } from '../../services/api/billing'
import { buildingsApi } from '../../services/api/buildings'
import {
  INVOICE_STATUS_FILTERS,
  PAYMENT_METHODS,
  type BillingType,
  type Invoice,
  type InvoiceStatus,
  type PaymentMethod,
  type PaymentStatus,
} from '../../types/billing'
import { extractApiErrorMessage } from '../../utils/error'

const invoiceBadgeVariant: Record<InvoiceStatus, 'green' | 'amber' | 'red' | 'slate'> = {
  paid: 'green',
  partially_paid: 'amber',
  unpaid: 'slate',
  overdue: 'red',
  void: 'slate',
}

const paymentBadgeVariant: Record<PaymentStatus, 'green' | 'amber' | 'red' | 'slate'> = {
  verified: 'green',
  pending: 'amber',
  rejected: 'red',
  reversed: 'slate',
}

export function BuildingBillingPage() {
  const { id: orgId, buildingId } = useParams<{ id: string; buildingId: string }>()
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const [activeTab, setActiveTab] = useState<'invoices' | 'payments'>('invoices')
  const [statusFilter, setStatusFilter] = useState('')
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [showCreateInvoice, setShowCreateInvoice] = useState(false)
  const [payingInvoice, setPayingInvoice] = useState<Invoice | null>(null)

  const [invoiceForm, setInvoiceForm] = useState({
    unit_id: '',
    billing_type: 'one_time' as BillingType,
    billing_period: new Date().toISOString().slice(0, 7),
    title: '',
    total_amount: '250.00',
  })

  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    payment_method: 'upi' as PaymentMethod,
    reference_number: '',
    notes: '',
  })

  const buildingQuery = useQuery({
    queryKey: ['building', orgId, buildingId],
    queryFn: () => buildingsApi.get(orgId!, buildingId!),
    enabled: Boolean(orgId && buildingId),
  })

  const unitsQuery = useQuery({
    queryKey: ['building-units', orgId, buildingId],
    queryFn: () => buildingsApi.listUnits(orgId!, buildingId!),
    enabled: Boolean(orgId && buildingId),
  })

  const invoicesQuery = useQuery({
    queryKey: ['building-invoices', orgId, buildingId, statusFilter],
    queryFn: () => billingApi.listInvoices(orgId!, buildingId!, statusFilter || undefined),
    enabled: Boolean(orgId && buildingId),
  })

  const paymentsQuery = useQuery({
    queryKey: ['building-payments', orgId, buildingId],
    queryFn: () => billingApi.listPayments(orgId!, buildingId!),
    enabled: Boolean(orgId && buildingId),
  })

  const role = buildingQuery.data?.effective_user_role
  const canManage = Boolean(user?.super_admin || role === 'building_admin' || role === 'treasurer')

  const createInvoiceMutation = useMutation({
    mutationFn: () =>
      billingApi.createInvoice(orgId!, buildingId!, {
        unit_id: Number(invoiceForm.unit_id),
        billing_type: invoiceForm.billing_type,
        billing_period: invoiceForm.billing_type === 'monthly' ? invoiceForm.billing_period : undefined,
        title: invoiceForm.title,
        total_amount: invoiceForm.total_amount,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['building-invoices', orgId, buildingId] })
      setShowCreateInvoice(false)
      setFeedback({ type: 'success', text: 'Invoice created successfully.' })
    },
    onError: (err) => setFeedback({ type: 'error', text: extractApiErrorMessage(err) }),
  })

  const submitPaymentMutation = useMutation({
    mutationFn: () =>
      billingApi.submitPayment(orgId!, buildingId!, payingInvoice!.id, {
        amount: paymentForm.amount,
        payment_method: paymentForm.payment_method,
        reference_number: paymentForm.reference_number || undefined,
        notes: paymentForm.notes || undefined,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['building-payments', orgId, buildingId] })
      setPayingInvoice(null)
      setFeedback({ type: 'success', text: 'Payment submitted and awaiting treasurer verification.' })
    },
    onError: (err) => setFeedback({ type: 'error', text: extractApiErrorMessage(err) }),
  })

  const verifyMutation = useMutation({
    mutationFn: (paymentId: number) => billingApi.verifyPayment(orgId!, buildingId!, paymentId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['building-payments', orgId, buildingId] })
      await queryClient.invalidateQueries({ queryKey: ['building-invoices', orgId, buildingId] })
      setFeedback({ type: 'success', text: 'Payment verified and invoice balance updated.' })
    },
    onError: (err) => setFeedback({ type: 'error', text: extractApiErrorMessage(err) }),
  })

  const rejectMutation = useMutation({
    mutationFn: ({ paymentId, reason }: { paymentId: number; reason: string }) =>
      billingApi.rejectPayment(orgId!, buildingId!, paymentId, reason),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['building-payments', orgId, buildingId] })
      setFeedback({ type: 'success', text: 'Payment rejected.' })
    },
    onError: (err) => setFeedback({ type: 'error', text: extractApiErrorMessage(err) }),
  })

  const reverseMutation = useMutation({
    mutationFn: ({ paymentId, reason }: { paymentId: number; reason: string }) =>
      billingApi.reversePayment(orgId!, buildingId!, paymentId, reason),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['building-payments', orgId, buildingId] })
      await queryClient.invalidateQueries({ queryKey: ['building-invoices', orgId, buildingId] })
      setFeedback({ type: 'success', text: 'Payment reversed and invoice balance recalculated.' })
    },
    onError: (err) => setFeedback({ type: 'error', text: extractApiErrorMessage(err) }),
  })

  const voidMutation = useMutation({
    mutationFn: (invoiceId: number) => billingApi.voidInvoice(orgId!, buildingId!, invoiceId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['building-invoices', orgId, buildingId] })
      setFeedback({ type: 'success', text: 'Invoice voided.' })
    },
    onError: (err) => setFeedback({ type: 'error', text: extractApiErrorMessage(err) }),
  })

  if (buildingQuery.isLoading || invoicesQuery.isLoading) {
    return <Spinner label="Loading billing and payments..." />
  }

  const invoices = invoicesQuery.data ?? []
  const payments = paymentsQuery.data ?? []
  const units = unitsQuery.data ?? []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {buildingQuery.data?.name} — Billing &amp; Payments
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track monthly &amp; one-time invoices, partial payments, verifications, and reversals.
          </p>
        </div>

        <div className="flex gap-2">
          <Link to={`/organizations/${orgId}/buildings/${buildingId}`}>
            <Button variant="secondary">Back to Building</Button>
          </Link>
          {canManage && (
            <Button onClick={() => setShowCreateInvoice((p) => !p)}>
              <Plus className="h-4 w-4" />
              New Invoice
            </Button>
          )}
        </div>
      </div>

      {feedback && <Alert variant={feedback.type}>{feedback.text}</Alert>}

      {showCreateInvoice && canManage && (
        <Card title="Create Invoice">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              createInvoiceMutation.mutate()
            }}
            className="grid grid-cols-1 gap-4 sm:grid-cols-4"
          >
            <Select
              label="Unit"
              value={invoiceForm.unit_id}
              onChange={(e) => setInvoiceForm((p) => ({ ...p, unit_id: e.target.value }))}
              options={[
                { value: '', label: 'Select unit...' },
                ...units.map((u) => ({ value: String(u.id), label: u.unit_number })),
              ]}
            />
            <Select
              label="Billing Type"
              value={invoiceForm.billing_type}
              onChange={(e) => setInvoiceForm((p) => ({ ...p, billing_type: e.target.value as BillingType }))}
              options={[
                { value: 'one_time', label: 'One-Time' },
                { value: 'monthly', label: 'Monthly' },
              ]}
            />
            <Input
              label="Title"
              placeholder="Monthly Maintenance"
              value={invoiceForm.title}
              onChange={(e) => setInvoiceForm((p) => ({ ...p, title: e.target.value }))}
            />
            <Input
              label="Amount (INR)"
              value={invoiceForm.total_amount}
              onChange={(e) => setInvoiceForm((p) => ({ ...p, total_amount: e.target.value }))}
            />
            {invoiceForm.billing_type === 'monthly' && (
              <Input
                label="Billing Period (YYYY-MM)"
                value={invoiceForm.billing_period}
                onChange={(e) => setInvoiceForm((p) => ({ ...p, billing_period: e.target.value }))}
              />
            )}
            <div className="flex items-end gap-2 sm:col-span-4 sm:justify-end">
              <Button type="button" variant="secondary" onClick={() => setShowCreateInvoice(false)}>
                Cancel
              </Button>
              <Button type="submit" isLoading={createInvoiceMutation.isPending}>
                Issue Invoice
              </Button>
            </div>
          </form>
        </Card>
      )}

      {payingInvoice && (
        <Card title={`Record Payment for ${payingInvoice.invoice_number} (Balance: ${payingInvoice.balance_due})`}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              submitPaymentMutation.mutate()
            }}
            className="grid grid-cols-1 items-end gap-4 sm:grid-cols-4"
          >
            <Input
              label="Amount"
              value={paymentForm.amount}
              onChange={(e) => setPaymentForm((p) => ({ ...p, amount: e.target.value }))}
            />
            <Select
              label="Payment Method"
              options={PAYMENT_METHODS}
              value={paymentForm.payment_method}
              onChange={(e) => setPaymentForm((p) => ({ ...p, payment_method: e.target.value as PaymentMethod }))}
            />
            <Input
              label="Reference #"
              placeholder="UPI / UTR / Receipt #"
              value={paymentForm.reference_number}
              onChange={(e) => setPaymentForm((p) => ({ ...p, reference_number: e.target.value }))}
            />
            <div className="flex gap-2">
              <Button type="button" variant="secondary" onClick={() => setPayingInvoice(null)}>
                Cancel
              </Button>
              <Button type="submit" isLoading={submitPaymentMutation.isPending}>
                Submit Payment
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="flex gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('invoices')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium ${
            activeTab === 'invoices' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'
          }`}
        >
          <FileText className="h-4 w-4" />
          Invoices ({invoices.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('payments')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium ${
            activeTab === 'payments' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'
          }`}
        >
          <CreditCard className="h-4 w-4" />
          Payments ({payments.length})
        </button>
      </div>

      {activeTab === 'invoices' && (
        <Card
          title="Invoices"
          actions={
            <select
              aria-label="Filter by invoice status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700"
            >
              {INVOICE_STATUS_FILTERS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          }
        >
          {invoices.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">No invoices found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead>
                  <tr className="text-left text-xs font-semibold uppercase text-slate-500">
                    <th className="py-3 pr-4">Invoice #</th>
                    <th className="py-3 pr-4">Unit</th>
                    <th className="py-3 pr-4">Title</th>
                    <th className="py-3 pr-4">Total</th>
                    <th className="py-3 pr-4">Paid</th>
                    <th className="py-3 pr-4">Balance</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="py-3 pr-4 font-mono text-xs text-slate-900">{inv.invoice_number}</td>
                      <td className="py-3 pr-4 font-medium">{inv.unit_number}</td>
                      <td className="py-3 pr-4 text-slate-700">{inv.title}</td>
                      <td className="py-3 pr-4 font-mono">
                        {inv.currency} {inv.total_amount}
                      </td>
                      <td className="py-3 pr-4 font-mono text-emerald-700">
                        {inv.currency} {inv.paid_amount}
                      </td>
                      <td className="py-3 pr-4 font-mono font-semibold">
                        {inv.currency} {inv.balance_due}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={invoiceBadgeVariant[inv.status]}>{inv.status.replace('_', ' ')}</Badge>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {inv.status !== 'paid' && inv.status !== 'void' && (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => {
                                setPayingInvoice(inv)
                                setPaymentForm((p) => ({ ...p, amount: inv.balance_due }))
                              }}
                            >
                              Record Payment
                            </Button>
                          )}
                          {canManage && inv.status !== 'void' && Number(inv.paid_amount) === 0 && (
                            <Button
                              size="sm"
                              variant="secondary"
                              isLoading={voidMutation.isPending}
                              onClick={() => voidMutation.mutate(inv.id)}
                            >
                              Void
                            </Button>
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
      )}

      {activeTab === 'payments' && (
        <Card title="Payments Ledger">
          {payments.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">No payments recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead>
                  <tr className="text-left text-xs font-semibold uppercase text-slate-500">
                    <th className="py-3 pr-4">Invoice #</th>
                    <th className="py-3 pr-4">Unit</th>
                    <th className="py-3 pr-4">Method</th>
                    <th className="py-3 pr-4">Amount</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Reference</th>
                    {canManage && <th className="py-3 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 pr-4 font-mono text-xs">{p.invoice_number}</td>
                      <td className="py-3 pr-4">{p.unit_number}</td>
                      <td className="py-3 pr-4 uppercase text-xs">{p.payment_method.replace('_', ' ')}</td>
                      <td className="py-3 pr-4 font-mono">
                        {p.currency} {p.amount}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={paymentBadgeVariant[p.status]}>{p.status}</Badge>
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-500">{p.reference_number || '—'}</td>
                      {canManage && (
                        <td className="py-3 text-right">
                          <div className="inline-flex gap-1">
                            {p.status === 'pending' && (
                              <>
                                <Button
                                  size="sm"
                                  aria-label={`Verify payment ${p.id}`}
                                  onClick={() => verifyMutation.mutate(p.id)}
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  Verify
                                </Button>
                                <Button
                                  size="sm"
                                  variant="danger"
                                  aria-label={`Reject payment ${p.id}`}
                                  onClick={() =>
                                    rejectMutation.mutate({ paymentId: p.id, reason: 'Invalid payment reference' })
                                  }
                                >
                                  <X className="h-3.5 w-3.5" />
                                  Reject
                                </Button>
                              </>
                            )}
                            {p.status === 'verified' && (
                              <Button
                                size="sm"
                                variant="secondary"
                                aria-label={`Reverse payment ${p.id}`}
                                onClick={() =>
                                  reverseMutation.mutate({ paymentId: p.id, reason: 'Transaction reversed by treasurer' })
                                }
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Reverse
                              </Button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  )
}
