import { ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/Button'

export function AccessDeniedPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <div className="rounded-full bg-red-50 p-4 text-red-600">
        <ShieldAlert className="h-10 w-10" />
      </div>
      <h1 className="mt-4 text-2xl font-bold text-slate-900">Access Denied</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        You do not have permission to view this resource or perform this action within the selected organization.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/dashboard">
          <Button>Return to Dashboard</Button>
        </Link>
        <Link to="/organizations">
          <Button variant="secondary">Switch Organization</Button>
        </Link>
      </div>
    </div>
  )
}
