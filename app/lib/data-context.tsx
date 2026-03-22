
import React, { createContext, useContext, useState, useEffect, useCallback } from "react"
import type {
  Customer,
  Staff,
  Project,
  Purchase,
  Transaction,
  AuditLog,
  ApprovalStatus,
  Role,
  PermissionModule,
  PermissionAction,
} from "~/types"
import {
  mockCustomers,
  mockStaff,
  mockProjects,
  mockPurchases,
  mockTransactions,
  mockAuditLogs,
  mockRoles,
  generateUniqueId,
} from "~/lib/mock-data"

interface DataContextType {
  // Roles
  roles: Role[]
  addRole: (role: Omit<Role, "id" | "createdAt" | "updatedAt">) => void
  updateRole: (id: string, role: Partial<Role>) => void
  deleteRole: (id: string) => void
  getRole: (id: string) => Role | undefined
  hasPermission: (roleId: string, module: PermissionModule, action: PermissionAction) => boolean
  getRoleByStaffId: (staffId: string) => Role | undefined

  // Customers
  customers: Customer[]
  addCustomer: (customer: Omit<Customer, "id" | "createdAt" | "updatedAt">) => void
  updateCustomer: (id: string, customer: Partial<Customer>) => void
  deleteCustomer: (id: string) => void
  getCustomer: (id: string) => Customer | undefined

  // Staff
  staff: Staff[]
  addStaff: (staff: Omit<Staff, "id" | "createdAt" | "updatedAt">) => void
  updateStaff: (id: string, staff: Partial<Staff>) => void
  deleteStaff: (id: string) => void
  getStaff: (id: string) => Staff | undefined
  getManagers: () => Staff[]

  // Projects
  projects: Project[]
  addProject: (project: Omit<Project, "id" | "zones" | "createdAt" | "updatedAt" | "approvalStatus">) => void
  updateProject: (id: string, project: Partial<Project>) => void
  deleteProject: (id: string) => void
  getProject: (id: string) => Project | undefined
  approveProject: (id: string, managerId: string) => void
  rejectProject: (id: string, managerId: string, reason: string) => void
  addZone: (projectId: string, zone: Omit<Project["zones"][0], "id" | "projectId" | "createdAt" | "updatedAt">) => void
  updateZone: (projectId: string, zoneId: string, zone: Partial<Project["zones"][0]>) => void
  deleteZone: (projectId: string, zoneId: string) => void

  // Purchases
  purchases: Purchase[]
  addPurchase: (purchase: Omit<Purchase, "id" | "payments" | "createdAt" | "updatedAt" | "approvalStatus" | "status">) => void
  updatePurchase: (id: string, purchase: Partial<Purchase>) => void
  deletePurchase: (id: string) => void
  getPurchase: (id: string) => Purchase | undefined
  approvePurchase: (id: string, managerId: string) => void
  rejectPurchase: (id: string, managerId: string, reason: string) => void
  addPayment: (purchaseId: string, payment: Omit<Purchase["payments"][0], "id" | "purchaseId" | "createdAt">) => void

  // Transactions
  transactions: Transaction[]
  addTransaction: (transaction: Omit<Transaction, "id" | "createdAt">) => void
  updateTransaction: (id: string, transaction: Partial<Transaction>) => void
  deleteTransaction: (id: string) => void

  // Audit Logs
  auditLogs: AuditLog[]

  // Pending Approvals
  getPendingProjectsCount: () => number
  getPendingPurchasesCount: () => number
}

const DataContext = createContext<DataContextType | undefined>(undefined)

const STORAGE_KEY = "land-sale-data"

interface StoredData {
  roles: Role[]
  customers: Customer[]
  staff: Staff[]
  projects: Project[]
  purchases: Purchase[]
  transactions: Transaction[]
  auditLogs: AuditLog[]
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [roles, setRoles] = useState<Role[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [staff, setStaff] = useState<Staff[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([])
  const [isLoaded, setIsLoaded] = useState(false)

  // Load from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      try {
        const data: StoredData = JSON.parse(stored)
        setRoles(data.roles || mockRoles)
        setCustomers(data.customers || mockCustomers)
        setStaff(data.staff || mockStaff)
        // Merge new fields from mock data into stored projects (for googleMapLink and designImage)
        const mergedProjects = (data.projects || mockProjects).map(proj => {
          const mockProject = mockProjects.find(mp => mp.id === proj.id)
          if (mockProject) {
            return {
              ...proj,
              googleMapLink: proj.googleMapLink || mockProject.googleMapLink,
              designImage: proj.designImage || mockProject.designImage,
            }
          }
          return proj
        })
        setProjects(mergedProjects)
        setPurchases(data.purchases || mockPurchases)
        setTransactions(data.transactions || mockTransactions)
        setAuditLogs(data.auditLogs || mockAuditLogs)
      } catch {
        // If parsing fails, use mock data
        setRoles(mockRoles)
        setCustomers(mockCustomers)
        setStaff(mockStaff)
        setProjects(mockProjects)
        setPurchases(mockPurchases)
        setTransactions(mockTransactions)
        setAuditLogs(mockAuditLogs)
      }
    } else {
      // First load - use mock data
      setRoles(mockRoles)
      setCustomers(mockCustomers)
      setStaff(mockStaff)
      setProjects(mockProjects)
      setPurchases(mockPurchases)
      setTransactions(mockTransactions)
      setAuditLogs(mockAuditLogs)
    }
    setIsLoaded(true)
  }, [])

  // Save to localStorage whenever data changes
  useEffect(() => {
    if (!isLoaded) return
    const data: StoredData = {
      roles,
      customers,
      staff,
      projects,
      purchases,
      transactions,
      auditLogs,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  }, [roles, customers, staff, projects, purchases, transactions, auditLogs, isLoaded])

  // Role methods
  const addRole = useCallback((role: Omit<Role, "id" | "createdAt" | "updatedAt">) => {
    const now = new Date().toISOString()
    const newRole: Role = {
      ...role,
      id: generateUniqueId("role"),
      createdAt: now,
      updatedAt: now,
    }
    setRoles(prev => [...prev, newRole])
  }, [])

  const updateRole = useCallback((id: string, updates: Partial<Role>) => {
    setRoles(prev =>
      prev.map(r =>
        r.id === id ? { ...r, ...updates, updatedAt: new Date().toISOString() } : r
      )
    )
  }, [])

  const deleteRole = useCallback((id: string) => {
    setRoles(prev => prev.filter(r => r.id !== id))
  }, [])

  const getRole = useCallback((id: string) => roles.find(r => r.id === id), [roles])

  const hasPermission = useCallback((roleId: string, module: PermissionModule, action: PermissionAction) => {
    const role = roles.find(r => r.id === roleId)
    if (!role) return false
    const permission = role.permissions.find(p => p.module === module)
    if (!permission) return false
    return permission.actions.includes(action)
  }, [roles])

  const getRoleByStaffId = useCallback((staffId: string) => {
    const staffMember = staff.find(s => s.id === staffId)
    if (!staffMember) return undefined
    return roles.find(r => r.id === staffMember.roleId)
  }, [staff, roles])

  // Customer methods
  const addCustomer = useCallback((customer: Omit<Customer, "id" | "createdAt" | "updatedAt">) => {
    const now = new Date().toISOString()
    const newCustomer: Customer = {
      ...customer,
      id: generateUniqueId("cust"),
      createdAt: now,
      updatedAt: now,
    }
    setCustomers(prev => [...prev, newCustomer])
  }, [])

  const updateCustomer = useCallback((id: string, updates: Partial<Customer>) => {
    setCustomers(prev =>
      prev.map(c =>
        c.id === id ? { ...c, ...updates, updatedAt: new Date().toISOString() } : c
      )
    )
  }, [])

  const deleteCustomer = useCallback((id: string) => {
    setCustomers(prev => prev.filter(c => c.id !== id))
  }, [])

  const getCustomer = useCallback((id: string) => customers.find(c => c.id === id), [customers])

  // Staff methods
  const addStaff = useCallback((staffMember: Omit<Staff, "id" | "createdAt" | "updatedAt">) => {
    const now = new Date().toISOString()
    const newStaff: Staff = {
      ...staffMember,
      id: generateUniqueId("staff"),
      createdAt: now,
      updatedAt: now,
    }
    setStaff(prev => [...prev, newStaff])
  }, [])

  const updateStaff = useCallback((id: string, updates: Partial<Staff>) => {
    setStaff(prev =>
      prev.map(s =>
        s.id === id ? { ...s, ...updates, updatedAt: new Date().toISOString() } : s
      )
    )
  }, [])

  const deleteStaff = useCallback((id: string) => {
    setStaff(prev => prev.filter(s => s.id !== id))
  }, [])

  const getStaff = useCallback((id: string) => staff.find(s => s.id === id), [staff])

  const getManagers = useCallback(() => {
    return staff.filter(s => {
      const role = roles.find(r => r.id === s.roleId)
      return role && hasPermission(role.id, "projects", "approve") && s.status === "active"
    })
  }, [staff, roles, hasPermission])

  // Project methods
  const addProject = useCallback((project: Omit<Project, "id" | "zones" | "createdAt" | "updatedAt" | "approvalStatus">) => {
    const now = new Date().toISOString()
    const newProject: Project = {
      ...project,
      id: generateUniqueId("proj"),
      zones: [],
      approvalStatus: "pending",
      status: "draft",
      createdAt: now,
      updatedAt: now,
    }
    setProjects(prev => [...prev, newProject])
  }, [])

  const updateProject = useCallback((id: string, updates: Partial<Project>) => {
    setProjects(prev =>
      prev.map(p =>
        p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p
      )
    )
  }, [])

  const deleteProject = useCallback((id: string) => {
    setProjects(prev => prev.filter(p => p.id !== id))
  }, [])

  const getProject = useCallback((id: string) => projects.find(p => p.id === id), [projects])

  const approveProject = useCallback((id: string, managerId: string) => {
    const now = new Date().toISOString()
    setProjects(prev =>
      prev.map(p =>
        p.id === id
          ? {
              ...p,
              approvalStatus: "approved" as ApprovalStatus,
              approvedBy: managerId,
              approvedAt: now,
              status: "open",
              rejectionReason: undefined,
              updatedAt: now,
            }
          : p
      )
    )
  }, [])

  const rejectProject = useCallback((id: string, managerId: string, reason: string) => {
    const now = new Date().toISOString()
    setProjects(prev =>
      prev.map(p =>
        p.id === id
          ? {
              ...p,
              approvalStatus: "rejected" as ApprovalStatus,
              rejectionReason: reason,
              updatedAt: now,
            }
          : p
      )
    )
  }, [])

  const addZone = useCallback((projectId: string, zone: Omit<Project["zones"][0], "id" | "projectId" | "createdAt" | "updatedAt">) => {
    const now = new Date().toISOString()
    const newZone: Project["zones"][0] = {
      ...zone,
      id: generateUniqueId("zone"),
      projectId,
      createdAt: now,
      updatedAt: now,
    }
    setProjects(prev =>
      prev.map(p =>
        p.id === projectId
          ? { ...p, zones: [...p.zones, newZone], updatedAt: now }
          : p
      )
    )
  }, [])

  const updateZone = useCallback((projectId: string, zoneId: string, updates: Partial<Project["zones"][0]>) => {
    const now = new Date().toISOString()
    setProjects(prev =>
      prev.map(p =>
        p.id === projectId
          ? {
              ...p,
              zones: p.zones.map(z =>
                z.id === zoneId ? { ...z, ...updates, updatedAt: now } : z
              ),
              updatedAt: now,
            }
          : p
      )
    )
  }, [])

  const deleteZone = useCallback((projectId: string, zoneId: string) => {
    const now = new Date().toISOString()
    setProjects(prev =>
      prev.map(p =>
        p.id === projectId
          ? { ...p, zones: p.zones.filter(z => z.id !== zoneId), updatedAt: now }
          : p
      )
    )
  }, [])

  // Purchase methods
  const addPurchase = useCallback((purchase: Omit<Purchase, "id" | "payments" | "createdAt" | "updatedAt" | "approvalStatus" | "status">) => {
    const now = new Date().toISOString()
    const newPurchase: Purchase = {
      ...purchase,
      id: generateUniqueId("purch"),
      payments: [],
      approvalStatus: "pending",
      status: "pending_approval",
      createdAt: now,
      updatedAt: now,
    }
    setPurchases(prev => [...prev, newPurchase])
  }, [])

  const updatePurchase = useCallback((id: string, updates: Partial<Purchase>) => {
    setPurchases(prev =>
      prev.map(p =>
        p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p
      )
    )
  }, [])

  const deletePurchase = useCallback((id: string) => {
    setPurchases(prev => prev.filter(p => p.id !== id))
  }, [])

  const getPurchase = useCallback((id: string) => purchases.find(p => p.id === id), [purchases])

  const approvePurchase = useCallback((id: string, managerId: string) => {
    const now = new Date().toISOString()
    setPurchases(prev =>
      prev.map(p =>
        p.id === id
          ? {
              ...p,
              approvalStatus: "approved" as ApprovalStatus,
              approvedBy: managerId,
              approvedAt: now,
              status: "ongoing",
              rejectionReason: undefined,
              updatedAt: now,
            }
          : p
      )
    )
  }, [])

  const rejectPurchase = useCallback((id: string, managerId: string, reason: string) => {
    const now = new Date().toISOString()
    setPurchases(prev =>
      prev.map(p =>
        p.id === id
          ? {
              ...p,
              approvalStatus: "rejected" as ApprovalStatus,
              status: "rejected",
              rejectionReason: reason,
              updatedAt: now,
            }
          : p
      )
    )
  }, [])

  const addPayment = useCallback((purchaseId: string, payment: Omit<Purchase["payments"][0], "id" | "purchaseId" | "createdAt">) => {
    const now = new Date().toISOString()
    const newPayment: Purchase["payments"][0] = {
      ...payment,
      id: generateUniqueId("pay"),
      purchaseId,
      createdAt: now,
    }
    setPurchases(prev =>
      prev.map(p =>
        p.id === purchaseId
          ? { ...p, payments: [...p.payments, newPayment], updatedAt: now }
          : p
      )
    )
  }, [])

  // Transaction methods
  const addTransaction = useCallback((transaction: Omit<Transaction, "id" | "createdAt">) => {
    const now = new Date().toISOString()
    const newTransaction: Transaction = {
      ...transaction,
      id: generateUniqueId("txn"),
      createdAt: now,
    }
    setTransactions(prev => [...prev, newTransaction])
  }, [])

  const updateTransaction = useCallback((id: string, updates: Partial<Transaction>) => {
    setTransactions(prev =>
      prev.map(t => (t.id === id ? { ...t, ...updates } : t))
    )
  }, [])

  const deleteTransaction = useCallback((id: string) => {
    setTransactions(prev => prev.filter(t => t.id !== id))
  }, [])

  // Pending counts
  const getPendingProjectsCount = useCallback(() => {
    return projects.filter(p => p.approvalStatus === "pending").length
  }, [projects])

  const getPendingPurchasesCount = useCallback(() => {
    return purchases.filter(p => p.approvalStatus === "pending").length
  }, [purchases])

  const value: DataContextType = {
    roles,
    addRole,
    updateRole,
    deleteRole,
    getRole,
    hasPermission,
    getRoleByStaffId,
    customers,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    getCustomer,
    staff,
    addStaff,
    updateStaff,
    deleteStaff,
    getStaff,
    getManagers,
    projects,
    addProject,
    updateProject,
    deleteProject,
    getProject,
    approveProject,
    rejectProject,
    addZone,
    updateZone,
    deleteZone,
    purchases,
    addPurchase,
    updatePurchase,
    deletePurchase,
    getPurchase,
    approvePurchase,
    rejectPurchase,
    addPayment,
    transactions,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    auditLogs,
    getPendingProjectsCount,
    getPendingPurchasesCount,
  }

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData() {
  const context = useContext(DataContext)
  if (!context) {
    throw new Error("useData must be used within a DataProvider")
  }
  return context
}
