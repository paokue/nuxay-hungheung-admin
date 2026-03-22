// Permission Types
export type PermissionModule = "customers" | "staff" | "projects" | "purchases" | "finance" | "audit" | "settings" | "roles";
export type PermissionAction = "view" | "create" | "edit" | "delete" | "approve";

export interface Permission {
  module: PermissionModule;
  actions: PermissionAction[];
}

export interface Role {
  id: string;
  name: string;
  description: string;
  permissions: Permission[];
  isSystem: boolean; // System roles cannot be deleted
  createdAt: string;
  updatedAt: string;
}

// Customer Types
export interface Customer {
  id: string;
  firstName: string;
  lastName: string;
  age: number;
  career: string;
  phone: string;
  village: string;
  district: string;
  province: string;
  guarantorName?: string;
  guarantorRelationship?: string;
  guarantorPhone?: string;
  referrerName?: string;
  referrerPhone?: string;
  createdAt: string;
  updatedAt: string;
}

// Staff Types
export type SalaryType = "fixed" | "commission" | "hybrid";
export type StaffStatus = "active" | "inactive";

export interface Staff {
  id: string;
  firstName: string;
  lastName: string;
  roleId: string; // Reference to Role
  phone: string;
  email: string;
  salaryType: SalaryType;
  baseSalary: number;
  commissionRate: number;
  joinDate: string;
  status: StaffStatus;
  createdAt: string;
  updatedAt: string;
}

// Approval Types
export type ApprovalStatus = "pending" | "approved" | "rejected";

export interface ApprovalInfo {
  approvalStatus: ApprovalStatus;
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
}

// Project Types
export type ProjectStatus = "draft" | "open" | "closed" | "sold_out";
export type ZoneStatus = "available" | "reserved" | "sold_out";

export interface Zone {
  id: string;
  projectId: string;
  name: string;
  pricePerSqm: number;
  totalArea: number;
  soldArea: number;
  status: ZoneStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Project extends ApprovalInfo {
  id: string;
  name: string;
  village: string;
  district: string;
  province: string;
  description: string;
  googleMapLink?: string;
  designImage?: string;
  status: ProjectStatus;
  zones: Zone[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

// Purchase Types
export type Currency = "KIP" | "THB" | "USD";
export type PurchaseStatus = "pending_approval" | "ongoing" | "completed" | "late" | "cancelled" | "rejected";
export type PaymentMethod = "cash" | "bank_transfer" | "mobile_banking";

export interface Payment {
  id: string;
  purchaseId: string;
  amount: number;
  currency: Currency;
  paymentDate: string;
  dueDate: string;
  method: PaymentMethod;
  receiptNumber: string;
  note?: string;
  createdAt: string;
}

export interface Purchase extends ApprovalInfo {
  id: string;
  customerId: string;
  staffId: string;
  projectId: string;
  zoneId: string;
  totalArea: number;
  pricePerSqm: number;
  totalPrice: number;
  currency: Currency;
  downPayment: number;
  installmentMonths: number;
  interestRate: number;
  latePenaltyRate: number;
  monthlyPayment: number;
  status: PurchaseStatus;
  payments: Payment[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

// Finance Types
export type TransactionType = "income" | "expense";
export type IncomeCategory = "land_sale" | "interest" | "penalty" | "other_income";
export type ExpenseCategory = "salary" | "commission" | "utilities" | "maintenance" | "marketing" | "other_expense";

export interface TransactionItem {
  name: string;
  quantity: number;
  price: number;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  category: IncomeCategory | ExpenseCategory;
  items: TransactionItem[];
  currency: Currency;
  date: string;
  note?: string;
  relatedPurchaseId?: string;
  relatedStaffId?: string;
  createdAt: string;
}

// Audit Log Types
export type AuditAction = "create" | "update" | "delete" | "approve" | "reject";
export type AuditModule = "customer" | "staff" | "project" | "zone" | "purchase" | "payment" | "transaction" | "role";

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  action: AuditAction;
  module: AuditModule;
  recordId: string;
  oldValue?: Record<string, unknown>;
  newValue?: Record<string, unknown>;
  timestamp: string;
}

// Dashboard Stats
export interface DashboardStats {
  totalCustomers: number;
  totalRevenue: number;
  activeProjects: number;
  pendingPayments: number;
  customersTrend: number;
  revenueTrend: number;
  projectsTrend: number;
  paymentsTrend: number;
  pendingApprovals: number;
}

// Helper type for permission checking
export type PermissionCheck = {
  module: PermissionModule;
  action: PermissionAction;
};
