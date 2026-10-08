import { Building2 } from 'lucide-react'
import { Outlet } from 'react-router-dom'

export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex items-center justify-center gap-2.5 text-indigo-600">
          <Building2 className="h-8 w-8" />
          <span className="text-2xl font-bold tracking-tight text-slate-900">MaintainX</span>
        </div>
        <p className="mt-2 text-center text-sm text-slate-500">
          Enterprise Building &amp; Facility Maintenance Platform
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-8 shadow-sm sm:px-8">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
