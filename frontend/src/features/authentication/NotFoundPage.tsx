import { FileQuestion } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/Button'

export function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="rounded-full bg-slate-100 p-4 text-slate-600">
        <FileQuestion className="h-10 w-10" />
      </div>
      <h1 className="mt-4 text-2xl font-bold text-slate-900">404 — Page Not Found</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        The page you requested does not exist or may have been moved.
      </p>
      <div className="mt-6">
        <Link to="/dashboard">
          <Button>Go to Dashboard</Button>
        </Link>
      </div>
    </div>
  )
}
