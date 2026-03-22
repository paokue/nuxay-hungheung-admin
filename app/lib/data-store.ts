import { create } from "zustand"
import { persist } from "zustand/middleware"
import type {
  Customer,
  Staff,
  Project,
  Purchase,
  Transaction,
  TransactionItem,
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

interface DataState {
  // Data
  roles: Role[]
  customers: Customer[]
  staff: Staff[]
  projects: Project[]
  purchases: Purchase[]
  transactions: Transaction[]
  auditLogs: AuditLog[]

  // Roles
  addRole: (role: Omit<Role, "id" | "createdAt" | "updatedAt">) => void
  updateRole: (id: string, role: Partial<Role>) => void
  deleteRole: (id: string) => void
  getRole: (id: string) => Role | undefined
  hasPermission: (roleId: string, module: PermissionModule, action: PermissionAction) => boolean
  getRoleByStaffId: (staffId: string) => Role | undefined

  // Customers
  addCustomer: (customer: Omit<Customer, "id" | "createdAt" | "updatedAt">) => void
  updateCustomer: (id: string, customer: Partial<Customer>) => void
  deleteCustomer: (id: string) => void
  getCustomer: (id: string) => Customer | undefined

  // Staff
  addStaff: (staff: Omit<Staff, "id" | "createdAt" | "updatedAt">) => void
  updateStaff: (id: string, staff: Partial<Staff>) => void
  deleteStaff: (id: string) => void
  getStaff: (id: string) => Staff | undefined
  getManagers: () => Staff[]

  // Projects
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
  addPurchase: (purchase: Omit<Purchase, "id" | "payments" | "createdAt" | "updatedAt" | "approvalStatus" | "status">) => void
  updatePurchase: (id: string, purchase: Partial<Purchase>) => void
  deletePurchase: (id: string) => void
  getPurchase: (id: string) => Purchase | undefined
  approvePurchase: (id: string, managerId: string) => void
  rejectPurchase: (id: string, managerId: string, reason: string) => void
  addPayment: (purchaseId: string, payment: Omit<Purchase["payments"][0], "id" | "purchaseId" | "createdAt">) => void

  // Transactions
  addTransaction: (transaction: Omit<Transaction, "id" | "createdAt">) => void
  updateTransaction: (id: string, transaction: Partial<Transaction>) => void
  deleteTransaction: (id: string) => void

  // Pending Approvals
  getPendingProjectsCount: () => number
  getPendingPurchasesCount: () => number
}

// Migrate old transactions that have `amount` instead of `items`
function migrateTransactions(transactions: (Transaction & { amount?: number })[]): Transaction[] {
  return transactions.map(t => {
    if (t.items) return t as Transaction
    // Old format: migrate amount to a single item
    const amount = t.amount || 0
    const { amount: _, ...rest } = t
    return {
      ...rest,
      items: [{ name: t.note || "Item", quantity: 1, price: amount }] as TransactionItem[],
    }
  })
}

export const useData = create<DataState>()(
  persist(
    (set, get) => ({
      // Initial data
      roles: mockRoles,
      customers: mockCustomers,
      staff: mockStaff,
      projects: mockProjects,
      purchases: mockPurchases,
      transactions: mockTransactions,
      auditLogs: mockAuditLogs,

      // Role methods
      addRole: (role) => {
        const now = new Date().toISOString()
        set((state) => ({
          roles: [...state.roles, { ...role, id: generateUniqueId("role"), createdAt: now, updatedAt: now }],
        }))
      },
      updateRole: (id, updates) => {
        set((state) => ({
          roles: state.roles.map((r) =>
            r.id === id ? { ...r, ...updates, updatedAt: new Date().toISOString() } : r
          ),
        }))
      },
      deleteRole: (id) => {
        set((state) => ({ roles: state.roles.filter((r) => r.id !== id) }))
      },
      getRole: (id) => get().roles.find((r) => r.id === id),
      hasPermission: (roleId, module, action) => {
        const role = get().roles.find((r) => r.id === roleId)
        if (!role) return false
        const permission = role.permissions.find((p) => p.module === module)
        if (!permission) return false
        return permission.actions.includes(action)
      },
      getRoleByStaffId: (staffId) => {
        const staffMember = get().staff.find((s) => s.id === staffId)
        if (!staffMember) return undefined
        return get().roles.find((r) => r.id === staffMember.roleId)
      },

      // Customer methods
      addCustomer: (customer) => {
        const now = new Date().toISOString()
        set((state) => ({
          customers: [...state.customers, { ...customer, id: generateUniqueId("cust"), createdAt: now, updatedAt: now }],
        }))
      },
      updateCustomer: (id, updates) => {
        set((state) => ({
          customers: state.customers.map((c) =>
            c.id === id ? { ...c, ...updates, updatedAt: new Date().toISOString() } : c
          ),
        }))
      },
      deleteCustomer: (id) => {
        set((state) => ({ customers: state.customers.filter((c) => c.id !== id) }))
      },
      getCustomer: (id) => get().customers.find((c) => c.id === id),

      // Staff methods
      addStaff: (staffMember) => {
        const now = new Date().toISOString()
        set((state) => ({
          staff: [...state.staff, { ...staffMember, id: generateUniqueId("staff"), createdAt: now, updatedAt: now }],
        }))
      },
      updateStaff: (id, updates) => {
        set((state) => ({
          staff: state.staff.map((s) =>
            s.id === id ? { ...s, ...updates, updatedAt: new Date().toISOString() } : s
          ),
        }))
      },
      deleteStaff: (id) => {
        set((state) => ({ staff: state.staff.filter((s) => s.id !== id) }))
      },
      getStaff: (id) => get().staff.find((s) => s.id === id),
      getManagers: () => {
        const { staff, roles, hasPermission } = get()
        return staff.filter((s) => {
          const role = roles.find((r) => r.id === s.roleId)
          return role && hasPermission(role.id, "projects", "approve") && s.status === "active"
        })
      },

      // Project methods
      addProject: (project) => {
        const now = new Date().toISOString()
        set((state) => ({
          projects: [
            ...state.projects,
            {
              ...project,
              id: generateUniqueId("proj"),
              zones: [],
              approvalStatus: "pending" as ApprovalStatus,
              status: "draft",
              createdAt: now,
              updatedAt: now,
            } as Project,
          ],
        }))
      },
      updateProject: (id, updates) => {
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p
          ),
        }))
      },
      deleteProject: (id) => {
        set((state) => ({ projects: state.projects.filter((p) => p.id !== id) }))
      },
      getProject: (id) => get().projects.find((p) => p.id === id),
      approveProject: (id, managerId) => {
        const now = new Date().toISOString()
        set((state) => ({
          projects: state.projects.map((p) =>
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
          ),
        }))
      },
      rejectProject: (id, _managerId, reason) => {
        const now = new Date().toISOString()
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === id
              ? {
                  ...p,
                  approvalStatus: "rejected" as ApprovalStatus,
                  rejectionReason: reason,
                  updatedAt: now,
                }
              : p
          ),
        }))
      },
      addZone: (projectId, zone) => {
        const now = new Date().toISOString()
        const newZone: Project["zones"][0] = {
          ...zone,
          id: generateUniqueId("zone"),
          projectId,
          createdAt: now,
          updatedAt: now,
        }
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === projectId ? { ...p, zones: [...p.zones, newZone], updatedAt: now } : p
          ),
        }))
      },
      updateZone: (projectId, zoneId, updates) => {
        const now = new Date().toISOString()
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  zones: p.zones.map((z) => (z.id === zoneId ? { ...z, ...updates, updatedAt: now } : z)),
                  updatedAt: now,
                }
              : p
          ),
        }))
      },
      deleteZone: (projectId, zoneId) => {
        const now = new Date().toISOString()
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === projectId ? { ...p, zones: p.zones.filter((z) => z.id !== zoneId), updatedAt: now } : p
          ),
        }))
      },

      // Purchase methods
      addPurchase: (purchase) => {
        const now = new Date().toISOString()
        set((state) => ({
          purchases: [
            ...state.purchases,
            {
              ...purchase,
              id: generateUniqueId("purch"),
              payments: [],
              approvalStatus: "pending" as ApprovalStatus,
              status: "pending_approval",
              createdAt: now,
              updatedAt: now,
            } as Purchase,
          ],
        }))
      },
      updatePurchase: (id, updates) => {
        set((state) => ({
          purchases: state.purchases.map((p) =>
            p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p
          ),
        }))
      },
      deletePurchase: (id) => {
        set((state) => ({ purchases: state.purchases.filter((p) => p.id !== id) }))
      },
      getPurchase: (id) => get().purchases.find((p) => p.id === id),
      approvePurchase: (id, managerId) => {
        const now = new Date().toISOString()
        set((state) => ({
          purchases: state.purchases.map((p) =>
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
          ),
        }))
      },
      rejectPurchase: (id, _managerId, reason) => {
        const now = new Date().toISOString()
        set((state) => ({
          purchases: state.purchases.map((p) =>
            p.id === id
              ? {
                  ...p,
                  approvalStatus: "rejected" as ApprovalStatus,
                  status: "rejected",
                  rejectionReason: reason,
                  updatedAt: now,
                }
              : p
          ),
        }))
      },
      addPayment: (purchaseId, payment) => {
        const now = new Date().toISOString()
        const newPayment: Purchase["payments"][0] = {
          ...payment,
          id: generateUniqueId("pay"),
          purchaseId,
          createdAt: now,
        }
        set((state) => ({
          purchases: state.purchases.map((p) =>
            p.id === purchaseId ? { ...p, payments: [...p.payments, newPayment], updatedAt: now } : p
          ),
        }))
      },

      // Transaction methods
      addTransaction: (transaction) => {
        const now = new Date().toISOString()
        set((state) => ({
          transactions: [
            ...state.transactions,
            { ...transaction, id: generateUniqueId("txn"), createdAt: now },
          ],
        }))
      },
      updateTransaction: (id, updates) => {
        set((state) => ({
          transactions: state.transactions.map((t) => (t.id === id ? { ...t, ...updates } : t)),
        }))
      },
      deleteTransaction: (id) => {
        set((state) => ({ transactions: state.transactions.filter((t) => t.id !== id) }))
      },

      // Pending counts
      getPendingProjectsCount: () => get().projects.filter((p) => p.approvalStatus === "pending").length,
      getPendingPurchasesCount: () => get().purchases.filter((p) => p.approvalStatus === "pending").length,
    }),
    {
      name: "land-sale-data",
      // Merge stored data with defaults, and handle migration
      merge: (persisted, current) => {
        const stored = persisted as Partial<DataState> | undefined
        if (!stored) return current

        // Merge projects to keep googleMapLink/designImage from mock data
        const mergedProjects = (stored.projects || current.projects).map((proj) => {
          const mockProject = mockProjects.find((mp) => mp.id === proj.id)
          if (mockProject) {
            return {
              ...proj,
              googleMapLink: proj.googleMapLink || mockProject.googleMapLink,
              designImage: proj.designImage || mockProject.designImage,
            }
          }
          return proj
        })

        // Migrate old transactions (amount -> items)
        const migratedTransactions = migrateTransactions(
          (stored.transactions || current.transactions) as (Transaction & { amount?: number })[]
        )

        return {
          ...current,
          roles: stored.roles || current.roles,
          customers: stored.customers || current.customers,
          staff: stored.staff || current.staff,
          projects: mergedProjects,
          purchases: stored.purchases || current.purchases,
          transactions: migratedTransactions,
          auditLogs: stored.auditLogs || current.auditLogs,
        }
      },
      // Only persist data, not actions
      partialize: (state) => ({
        roles: state.roles,
        customers: state.customers,
        staff: state.staff,
        projects: state.projects,
        purchases: state.purchases,
        transactions: state.transactions,
        auditLogs: state.auditLogs,
      }),
    }
  )
)
