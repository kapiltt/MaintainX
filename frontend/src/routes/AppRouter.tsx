import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AccessDeniedPage } from '../features/authentication/AccessDeniedPage'
import { LoginPage } from '../features/authentication/LoginPage'
import { NotFoundPage } from '../features/authentication/NotFoundPage'
import { RegisterPage } from '../features/authentication/RegisterPage'
import { BuildingBillingPage } from '../features/billing/BuildingBillingPage'
import { BuildingAddUnitPage } from '../features/buildings/BuildingAddUnitPage'
import { BuildingDetailPage } from '../features/buildings/BuildingDetailPage'
import { BuildingRolesPage } from '../features/buildings/BuildingRolesPage'
import { BuildingsListPage } from '../features/buildings/BuildingsListPage'
import { BuildingStructurePage } from '../features/buildings/BuildingStructurePage'
import { UnitDetailPage } from '../features/buildings/UnitDetailPage'
import { DashboardPage } from '../features/dashboard/DashboardPage'
import { BuildingExpensesPage } from '../features/expenses/BuildingExpensesPage'
import { ActivityLogsPage } from '../features/operations/ActivityLogsPage'
import { BuildingOperationsPage } from '../features/operations/BuildingOperationsPage'
import { OrganizationMembersPage } from '../features/organizations/OrganizationMembersPage'
import { OrganizationProfilePage } from '../features/organizations/OrganizationProfilePage'
import { OrganizationSelectPage } from '../features/organizations/OrganizationSelectPage'
import { AppLayout } from '../layouts/AppLayout'
import { AuthLayout } from '../layouts/AuthLayout'
import { ProtectedRoute } from './ProtectedRoute'

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/organizations" element={<OrganizationSelectPage />} />
          <Route path="/organizations/:id" element={<OrganizationProfilePage />} />
          <Route path="/organizations/:id/members" element={<OrganizationMembersPage />} />
          <Route path="/organizations/:id/buildings" element={<BuildingsListPage />} />
          <Route path="/organizations/:id/buildings/:buildingId" element={<BuildingDetailPage />} />
          <Route path="/organizations/:id/buildings/:buildingId/units/new" element={<BuildingAddUnitPage />} />
          <Route path="/organizations/:id/buildings/:buildingId/units/:unitId" element={<UnitDetailPage />} />
          <Route path="/organizations/:id/buildings/:buildingId/structure" element={<BuildingStructurePage />} />
          <Route path="/organizations/:id/buildings/:buildingId/roles" element={<BuildingRolesPage />} />
          <Route path="/organizations/:id/buildings/:buildingId/expenses" element={<BuildingExpensesPage />} />
          <Route path="/organizations/:id/buildings/:buildingId/billing" element={<BuildingBillingPage />} />
          <Route path="/organizations/:id/buildings/:buildingId/operations" element={<BuildingOperationsPage />} />
          <Route path="/organizations/:id/activity" element={<ActivityLogsPage />} />
          <Route path="/access-denied" element={<AccessDeniedPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}
