import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { performTokenRefresh, setOnUnauthorized } from '../../services/api/client'
import { authService } from '../../services/auth/authService'
import { tokenStore } from '../../services/auth/tokenStore'
import type { LoginInput, RegisterInput, User } from '../../types/auth'
import type { Organization } from '../../types/organization'

const SELECTED_ORG_STORAGE_KEY = 'maintainx_selected_org_id'

export interface AuthContextValue {
  user: User | null
  organizations: Organization[]
  selectedOrganization: Organization | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (input: LoginInput) => Promise<void>
  register: (input: RegisterInput) => Promise<void>
  logout: () => Promise<void>
  refreshMe: () => Promise<void>
  selectOrganization: (orgId: number | null) => void
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [selectedOrgId, setSelectedOrgId] = useState<number | null>(() => {
    const stored = sessionStorage.getItem(SELECTED_ORG_STORAGE_KEY)
    return stored ? Number(stored) : null
  })
  const [isLoading, setIsLoading] = useState(true)

  const clearAuthState = useCallback(() => {
    tokenStore.clearAccessToken()
    setUser(null)
    setOrganizations([])
    setSelectedOrgId(null)
    sessionStorage.removeItem(SELECTED_ORG_STORAGE_KEY)
  }, [])

  const selectOrganization = useCallback((orgId: number | null) => {
    setSelectedOrgId(orgId)
    if (orgId === null) {
      sessionStorage.removeItem(SELECTED_ORG_STORAGE_KEY)
    } else {
      sessionStorage.setItem(SELECTED_ORG_STORAGE_KEY, String(orgId))
    }
  }, [])

  const refreshMe = useCallback(async () => {
    const me = await authService.getMe()
    setUser(me.user)
    setOrganizations(me.organizations)

    setSelectedOrgId((prevId) => {
      if (prevId && me.organizations.some((org) => org.id === prevId)) {
        return prevId
      }
      const fallbackId = me.organizations.length === 1 ? me.organizations[0].id : null
      if (fallbackId) {
        sessionStorage.setItem(SELECTED_ORG_STORAGE_KEY, String(fallbackId))
      } else {
        sessionStorage.removeItem(SELECTED_ORG_STORAGE_KEY)
      }
      return fallbackId
    })
  }, [])

  useEffect(() => {
    setOnUnauthorized(clearAuthState)
    return () => setOnUnauthorized(null)
  }, [clearAuthState])

  useEffect(() => {
    let active = true
    const bootstrap = async () => {
      try {
        const token = await performTokenRefresh()
        if (!token) {
          if (active) clearAuthState()
          return
        }
        const me = await authService.getMe()
        if (!active) return
        setUser(me.user)
        setOrganizations(me.organizations)
        if (me.organizations.length === 1) {
          selectOrganization(me.organizations[0].id)
        }
      } catch {
        if (active) {
          clearAuthState()
        }
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }
    bootstrap()
    return () => {
      active = false
    }
  }, [clearAuthState, selectOrganization])

  const login = useCallback(
    async (input: LoginInput) => {
      await authService.login(input)
      await refreshMe()
    },
    [refreshMe],
  )

  const register = useCallback(
    async (input: RegisterInput) => {
      await authService.register(input)
      await refreshMe()
    },
    [refreshMe],
  )

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } finally {
      clearAuthState()
    }
  }, [clearAuthState])

  const selectedOrganization = useMemo(
    () => organizations.find((org) => org.id === selectedOrgId) ?? null,
    [organizations, selectedOrgId],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      organizations,
      selectedOrganization,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      register,
      logout,
      refreshMe,
      selectOrganization,
    }),
    [user, organizations, selectedOrganization, isLoading, login, register, logout, refreshMe, selectOrganization],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
