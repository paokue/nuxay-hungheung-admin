
import React, { createContext, useContext, useState, useEffect, useCallback } from "react"

interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  roleId: string
  avatar?: string
}

interface AuthContextType {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<boolean>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const AUTH_STORAGE_KEY = "land-sale-auth"

// Demo users for login
const DEMO_USERS = [
  {
    id: "staff-001",
    email: "admin@landsale.com",
    password: "admin123",
    firstName: "Somchai",
    lastName: "Phongsavanh",
    roleId: "role-admin",
  },
  {
    id: "staff-002",
    email: "manager@landsale.com",
    password: "manager123",
    firstName: "Khamla",
    lastName: "Saysana",
    roleId: "role-manager",
  },
  {
    id: "staff-003",
    email: "superadmin@landsale.com",
    password: "super123",
    firstName: "Super",
    lastName: "Admin",
    roleId: "role-super-admin",
  },
  {
    id: "staff-003",
    email: "finance@landsale.com",
    password: "finance123",
    firstName: "Khamla",
    lastName: "Souphanthong",
    roleId: "role-finance",
  },
]

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Load user from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(AUTH_STORAGE_KEY)
    if (stored) {
      try {
        const userData = JSON.parse(stored)
        setUser(userData)
      } catch {
        localStorage.removeItem(AUTH_STORAGE_KEY)
      }
    }
    setIsLoading(false)
  }, [])

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 500))

    const foundUser = DEMO_USERS.find(
      u => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    )

    if (foundUser) {
      const userData: User = {
        id: foundUser.id,
        email: foundUser.email,
        firstName: foundUser.firstName,
        lastName: foundUser.lastName,
        roleId: foundUser.roleId,
      }
      setUser(userData)
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(userData))
      return true
    }

    return false
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    localStorage.removeItem(AUTH_STORAGE_KEY)
    // Use window.location for reliable navigation after logout
    window.location.href = "/login"
  }, [])

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
