
import React, { useState, useMemo } from "react"
import {
  Plus,
  Search,
  MoreHorizontal,
  Eye,
  CreditCard,
  Filter,
  DollarSign,
  TrendingUp,
  Clock,
  CheckCircle,
  ChevronDown,
  ChevronRight,
  XCircle,
  AlertTriangle,
  User,
  Phone,
  MapPin,
  Shield,
  UserPlus,
  Building2,
  Map,
  Layers,
  Calendar,
  Briefcase,
  ExternalLink,
} from "lucide-react"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Textarea } from "~/components/ui/textarea"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "~/components/ui/sheet"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { Badge } from "~/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card"
import { Progress } from "~/components/ui/progress"
import { Separator } from "~/components/ui/separator"
import { Alert, AlertDescription } from "~/components/ui/alert"
import { Avatar, AvatarFallback } from "~/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs"
import { AppHeader } from "~/components/app-header"
import { PurchaseForm } from "~/components/purchases/purchase-form"
import { PaymentForm } from "~/components/purchases/payment-form"
import { useData } from "~/lib/data-store"
import {
  formatCurrency,
  formatDate,
  calculateTotalPaid,
  calculateRemainingBalance,
} from "~/lib/currency"
import { toast } from "sonner"
import { cn } from "~/lib/utils"
import { useAuth } from "~/lib/auth-context"
import type { Purchase, PurchaseStatus, ApprovalStatus } from "~/types"

const statusConfig: Record<
  PurchaseStatus,
  { label: string; color: string; icon: typeof CheckCircle }
> = {
  pending_approval: {
    label: "Pending Approval",
    color: "bg-warning/10 text-warning border-warning/20",
    icon: Clock,
  },
  ongoing: {
    label: "Ongoing",
    color: "bg-primary/10 text-primary border-primary/20",
    icon: TrendingUp,
  },
  completed: {
    label: "Completed",
    color: "bg-success/10 text-success border-success/20",
    icon: CheckCircle,
  },
  late: {
    label: "Late",
    color: "bg-destructive/10 text-destructive border-destructive/20",
    icon: Clock,
  },
  cancelled: {
    label: "Cancelled",
    color: "bg-muted text-muted-foreground",
    icon: XCircle,
  },
  rejected: {
    label: "Rejected",
    color: "bg-destructive/10 text-destructive border-destructive/20",
    icon: XCircle,
  },
}

export default function PurchasesPage() {
  const { customers, staff, projects, purchases, addPurchase, addPayment, updatePurchase, approvePurchase, rejectPurchase, getStaff, hasPermission } =
    useData()
  const { user } = useAuth()

  const canCreate = user ? hasPermission(user.roleId, "purchases", "create") : false
  const canEdit = user ? hasPermission(user.roleId, "purchases", "edit") : false
  const canApprove = user ? hasPermission(user.roleId, "purchases", "approve") : false

  // UI State
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [expandedPurchases, setExpandedPurchases] = useState<Set<string>>(new Set())

  // Modal State
  const [purchaseFormOpen, setPurchaseFormOpen] = useState(false)
  const [paymentFormOpen, setPaymentFormOpen] = useState(false)
  const [detailOpen, setDetailOpen] = useState(false)
  const [selectedPurchase, setSelectedPurchase] = useState<Purchase | null>(null)

  // Rejection Modal State
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false)
  const [purchaseToReject, setPurchaseToReject] = useState<Purchase | null>(null)
  const [rejectionReason, setRejectionReason] = useState("")

  // Calculate stats
  const stats = useMemo(() => {
    const totalPurchases = purchases.length
    const totalRevenue = purchases
      .filter(p => p.approvalStatus === "approved")
      .reduce((sum, p) => sum + calculateTotalPaid(p.payments), 0)
    const ongoing = purchases.filter((p) => p.status === "ongoing").length
    const pendingApproval = purchases.filter((p) => p.approvalStatus === "pending").length

    return { totalPurchases, totalRevenue, ongoing, pendingApproval }
  }, [purchases])

  // Enrich purchases with related data
  const enrichedPurchases = useMemo(() => {
    return purchases.map((purchase) => {
      const customer = customers.find((c) => c.id === purchase.customerId)
      const staffMember = staff.find((s) => s.id === purchase.staffId)
      const project = projects.find((p) => p.id === purchase.projectId)
      const zone = project?.zones.find((z) => z.id === purchase.zoneId)
      const paid = calculateTotalPaid(purchase.payments)
      const remaining = calculateRemainingBalance(purchase.totalPrice, purchase.payments)
      const progress = (paid / purchase.totalPrice) * 100
      const createdByStaff = getStaff(purchase.createdBy)
      const approvedByStaff = purchase.approvedBy ? getStaff(purchase.approvedBy) : null

      return {
        ...purchase,
        customerName: customer
          ? `${customer.firstName} ${customer.lastName}`
          : "Unknown Customer",
        staffName: staffMember
          ? `${staffMember.firstName} ${staffMember.lastName}`
          : "Unknown Staff",
        projectName: project?.name || "Unknown Project",
        zoneName: zone?.name || "Unknown Zone",
        paid,
        remaining,
        progress,
        createdByName: createdByStaff ? `${createdByStaff.firstName} ${createdByStaff.lastName}` : "Unknown",
        approvedByName: approvedByStaff ? `${approvedByStaff.firstName} ${approvedByStaff.lastName}` : null,
      }
    })
  }, [purchases, customers, staff, projects, getStaff])

  // Filter purchases
  const filteredPurchases = useMemo(() => {
    return enrichedPurchases.filter((purchase) => {
      const matchesSearch =
        search === "" ||
        purchase.customerName.toLowerCase().includes(search.toLowerCase()) ||
        purchase.projectName.toLowerCase().includes(search.toLowerCase())

      const matchesStatus = statusFilter === "all" || purchase.status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [enrichedPurchases, search, statusFilter])

  // Toggle purchase expansion
  const togglePurchase = (purchaseId: string) => {
    setExpandedPurchases((prev) => {
      const next = new Set(prev)
      if (next.has(purchaseId)) {
        next.delete(purchaseId)
      } else {
        next.add(purchaseId)
      }
      return next
    })
  }

  // Handlers
  const handleAddPurchase = () => {
    setPurchaseFormOpen(true)
  }

  const handleViewPurchase = (purchase: (typeof enrichedPurchases)[0]) => {
    const originalPurchase = purchases.find((p) => p.id === purchase.id)
    if (originalPurchase) {
      setSelectedPurchase(originalPurchase)
      setDetailOpen(true)
    }
  }

  const handleRecordPayment = (purchase: (typeof enrichedPurchases)[0]) => {
    const originalPurchase = purchases.find((p) => p.id === purchase.id)
    if (originalPurchase) {
      setSelectedPurchase(originalPurchase)
      setPaymentFormOpen(true)
    }
  }

  const handlePurchaseSubmit = (
    data: Omit<Purchase, "id" | "payments" | "createdAt" | "updatedAt" | "approvalStatus" | "status">
  ) => {
    addPurchase(data)
    toast.success("Purchase created and sent for approval")
  }

  const handlePaymentSubmit = (
    data: Omit<Purchase["payments"][0], "id" | "purchaseId" | "createdAt">
  ) => {
    if (!selectedPurchase) return

    addPayment(selectedPurchase.id, data)

    // Check if payment completes the purchase
    const newTotalPaid = calculateTotalPaid(selectedPurchase.payments) + data.amount
    if (newTotalPaid >= selectedPurchase.totalPrice) {
      updatePurchase(selectedPurchase.id, { status: "completed" })
      toast.success("Payment recorded. Purchase completed!")
    } else {
      toast.success("Payment recorded successfully")
    }
  }

  // Approval handlers
  const handleApprovePurchase = (purchase: (typeof enrichedPurchases)[0]) => {
    const manager = staff.find(s => s.roleId === "role-manager" && s.status === "active")
    if (manager) {
      approvePurchase(purchase.id, manager.id)
      toast.success(`Purchase for "${purchase.customerName}" approved`)
    }
  }

  const handleOpenRejectDialog = (purchase: (typeof enrichedPurchases)[0]) => {
    const originalPurchase = purchases.find(p => p.id === purchase.id)
    if (originalPurchase) {
      setPurchaseToReject(originalPurchase)
      setRejectionReason("")
      setRejectDialogOpen(true)
    }
  }

  const handleRejectPurchase = () => {
    if (!purchaseToReject || !rejectionReason.trim()) return

    const manager = staff.find(s => s.roleId === "role-manager" && s.status === "active")
    if (manager) {
      rejectPurchase(purchaseToReject.id, manager.id, rejectionReason)
      toast.success("Purchase rejected")
    }
    setRejectDialogOpen(false)
    setPurchaseToReject(null)
    setRejectionReason("")
  }

  const statCards = [
    { title: "Total Purchases", value: stats.totalPurchases, icon: DollarSign },
    {
      title: "Total Revenue",
      value: formatCurrency(stats.totalRevenue, "KIP"),
      icon: TrendingUp,
      isLarge: true,
    },
    { title: "Ongoing", value: stats.ongoing, icon: Clock },
    {
      title: "Pending Approval",
      value: stats.pendingApproval,
      icon: Clock,
      isWarning: stats.pendingApproval > 0,
    },
  ]

  return (
    <>
      <AppHeader
        breadcrumbs={[{ label: "Sales", href: "#" }, { label: "Purchases" }]}
      />

      <div className="flex flex-1 flex-col gap-6 p-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Purchases</h1>
            <p className="text-sm text-muted-foreground">
              Manage land purchases and payment tracking.
            </p>
          </div>
          {canCreate && (
            <Button onClick={handleAddPurchase}>
              <Plus className="size-4" />
              New Purchase
            </Button>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {statCards.map((stat) => (
            <Card key={stat.title} className="shadow-none rounded-sm py-3 px-2">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <stat.icon
                  className={cn(
                    "size-4",
                    stat.isWarning ? "text-warning" : "text-muted-foreground"
                  )}
                />
              </CardHeader>
              <CardContent>
                <div
                  className={cn(
                    stat.isLarge ? "text-lg" : "text-2xl",
                    "font-bold",
                    stat.isWarning && "text-warning"
                  )}
                >
                  {stat.value}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by customer or project..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="size-4 text-muted-foreground" />
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending_approval">Pending Approval</SelectItem>
                <SelectItem value="ongoing">Ongoing</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="late">Late</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Purchases Table */}
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-8"></TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Project / Zone</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Progress</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPurchases.length > 0 ? (
                filteredPurchases.map((purchase) => {
                  const config = statusConfig[purchase.status]
                  const isExpanded = expandedPurchases.has(purchase.id)
                  const isPending = purchase.approvalStatus === "pending"
                  const isRejected = purchase.approvalStatus === "rejected"

                  return (
                    <React.Fragment key={purchase.id}>
                      <TableRow className="cursor-pointer">
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-6"
                            onClick={() => togglePurchase(purchase.id)}
                          >
                            {isExpanded ? (
                              <ChevronDown className="size-4" />
                            ) : (
                              <ChevronRight className="size-4" />
                            )}
                          </Button>
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">{purchase.customerName}</p>
                            <p className="text-xs text-muted-foreground">
                              by {purchase.staffName}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="text-sm">{purchase.projectName}</p>
                            <p className="text-xs text-muted-foreground">{purchase.zoneName}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <p className="font-medium">
                            {formatCurrency(purchase.totalPrice, purchase.currency)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {purchase.totalArea} m²
                          </p>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <Progress value={purchase.progress} className="h-2 w-20" />
                              <span className="text-xs text-muted-foreground">
                                {purchase.progress.toFixed(0)}%
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {formatCurrency(purchase.paid, purchase.currency)} paid
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={cn("border", config.color)}>{config.label}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {canApprove && isPending && (
                              <>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="size-8 text-success hover:bg-success/10"
                                  onClick={() => handleApprovePurchase(purchase)}
                                >
                                  <CheckCircle className="size-4" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="size-8 text-destructive hover:bg-destructive/10"
                                  onClick={() => handleOpenRejectDialog(purchase)}
                                >
                                  <XCircle className="size-4" />
                                </Button>
                              </>
                            )}
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="size-8">
                                  <MoreHorizontal className="size-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleViewPurchase(purchase)}>
                                  <Eye className="size-4" />
                                  View Details
                                </DropdownMenuItem>
                                {canEdit && purchase.status === "ongoing" && purchase.approvalStatus === "approved" && (
                                  <DropdownMenuItem
                                    onClick={() => handleRecordPayment(purchase)}
                                  >
                                    <CreditCard className="size-4" />
                                    Record Payment
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>

                      {/* Expanded Row */}
                      {isExpanded && (
                        <TableRow className="bg-muted/30">
                          <TableCell colSpan={7} className="p-4">
                            <div className="space-y-4">
                              {/* Rejection Reason */}
                              {isRejected && purchase.rejectionReason && (
                                <Alert variant="destructive">
                                  <AlertTriangle className="size-4" />
                                  <AlertDescription>
                                    <strong>Rejection Reason:</strong> {purchase.rejectionReason}
                                  </AlertDescription>
                                </Alert>
                              )}

                              {/* Purchase Info */}
                              <div className="grid gap-4 sm:grid-cols-3">
                                <div>
                                  <p className="text-xs text-muted-foreground">Created By</p>
                                  <p className="text-sm font-medium">{purchase.createdByName}</p>
                                </div>
                                {purchase.approvedByName && (
                                  <div>
                                    <p className="text-xs text-muted-foreground">Approved By</p>
                                    <p className="text-sm font-medium">{purchase.approvedByName}</p>
                                    <p className="text-xs text-muted-foreground">{formatDate(purchase.approvedAt!)}</p>
                                  </div>
                                )}
                                <div>
                                  <p className="text-xs text-muted-foreground">Monthly Payment</p>
                                  <p className="text-sm font-medium">{formatCurrency(purchase.monthlyPayment, purchase.currency)}</p>
                                </div>
                              </div>

                              {/* Payment History */}
                              {purchase.approvalStatus === "approved" && (
                                <div className="space-y-3">
                                  <div className="flex items-center justify-between">
                                    <h4 className="text-sm font-medium">Payment History</h4>
                                    {canEdit && purchase.status === "ongoing" && (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => handleRecordPayment(purchase)}
                                      >
                                        <Plus className="mr-1 size-3" />
                                        Add Payment
                                      </Button>
                                    )}
                                  </div>
                                  {purchase.payments.length > 0 ? (
                                    <div className="rounded-lg border bg-card">
                                      <Table>
                                        <TableHeader>
                                          <TableRow>
                                            <TableHead>Date</TableHead>
                                            <TableHead>Amount</TableHead>
                                            <TableHead>Method</TableHead>
                                            <TableHead>Receipt</TableHead>
                                            <TableHead>Note</TableHead>
                                          </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                          {purchase.payments.map((payment) => (
                                            <TableRow key={payment.id}>
                                              <TableCell>
                                                {formatDate(payment.paymentDate)}
                                              </TableCell>
                                              <TableCell className="font-medium">
                                                {formatCurrency(payment.amount, payment.currency)}
                                              </TableCell>
                                              <TableCell className="capitalize">
                                                {payment.method.replace("_", " ")}
                                              </TableCell>
                                              <TableCell className="font-mono text-xs">
                                                {payment.receiptNumber}
                                              </TableCell>
                                              <TableCell className="text-muted-foreground">
                                                {payment.note || "-"}
                                              </TableCell>
                                            </TableRow>
                                          ))}
                                        </TableBody>
                                      </Table>
                                    </div>
                                  ) : (
                                    <p className="text-sm text-muted-foreground text-center py-4">
                                      No payments recorded yet.
                                    </p>
                                  )}
                                </div>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </React.Fragment>
                  )
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center">
                    <p className="text-muted-foreground">
                      {search || statusFilter !== "all"
                        ? "No purchases match your search criteria."
                        : "No purchases yet. Create your first purchase to get started."}
                    </p>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Modals */}
      <PurchaseForm
        open={purchaseFormOpen}
        onOpenChange={setPurchaseFormOpen}
        customers={customers}
        staff={staff}
        projects={projects}
        onSubmit={handlePurchaseSubmit}
      />

      {selectedPurchase && (
        <PaymentForm
          open={paymentFormOpen}
          onOpenChange={setPaymentFormOpen}
          currency={selectedPurchase.currency}
          remainingBalance={calculateRemainingBalance(
            selectedPurchase.totalPrice,
            selectedPurchase.payments
          )}
          suggestedAmount={selectedPurchase.monthlyPayment}
          onSubmit={handlePaymentSubmit}
        />
      )}

      {/* Purchase Detail Sheet */}
      {selectedPurchase && (() => {
        const detailCustomer = customers.find(c => c.id === selectedPurchase.customerId)
        const detailProject = projects.find(p => p.id === selectedPurchase.projectId)
        const detailZone = detailProject?.zones.find(z => z.id === selectedPurchase.zoneId)
        const detailStaff = staff.find(s => s.id === selectedPurchase.staffId)
        const detailCreatedBy = getStaff(selectedPurchase.createdBy)
        const detailApprovedBy = selectedPurchase.approvedBy ? getStaff(selectedPurchase.approvedBy) : null
        const totalPaid = calculateTotalPaid(selectedPurchase.payments)
        const remaining = calculateRemainingBalance(selectedPurchase.totalPrice, selectedPurchase.payments)
        const progressPercent = (totalPaid / selectedPurchase.totalPrice) * 100

        return (
          <Sheet open={detailOpen} onOpenChange={setDetailOpen}>
            <SheetContent className="w-full sm:max-w-2xl overflow-y-auto p-4">
              <SheetHeader>
                {/* Header with status and purchase ID */}
                <div className="flex items-center justify-between">
                  <SheetTitle className="text-xl">Purchase Details</SheetTitle>
                  <Badge className={cn("border", statusConfig[selectedPurchase.status].color)}>
                    {statusConfig[selectedPurchase.status].label}
                  </Badge>
                </div>
                <SheetDescription className="flex items-center gap-3 text-xs">
                  <span className="font-mono">{selectedPurchase.id}</span>
                  <span>Created {formatDate(selectedPurchase.createdAt)}</span>
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-6">
                {/* Rejection Alert */}
                {selectedPurchase.approvalStatus === "rejected" && selectedPurchase.rejectionReason && (
                  <Alert variant="destructive">
                    <AlertTriangle className="size-4" />
                    <AlertDescription>
                      <strong>Rejection Reason:</strong> {selectedPurchase.rejectionReason}
                    </AlertDescription>
                  </Alert>
                )}

                {/* Payment Summary Card - Always visible at top */}
                <Card className="shadow-none border border-white rounded-sm">
                  <CardContent className="pt-2">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Total Price</p>
                        <p className="text-lg font-bold">{formatCurrency(selectedPurchase.totalPrice, selectedPurchase.currency)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-muted-foreground">Remaining</p>
                        <p className="text-lg font-bold text-destructive">{formatCurrency(remaining, selectedPurchase.currency)}</p>
                      </div>
                    </div>
                    <Progress value={progressPercent} className="h-2 mt-4" />
                    <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                      <span>Paid: {formatCurrency(totalPaid, selectedPurchase.currency)}</span>
                      <span>{progressPercent.toFixed(1)}%</span>
                    </div>
                    <Separator className="my-4" />
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-xs text-muted-foreground">Down Payment</p>
                        <p className="font-medium">{formatCurrency(selectedPurchase.downPayment, selectedPurchase.currency)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Monthly</p>
                        <p className="font-medium">{formatCurrency(selectedPurchase.monthlyPayment, selectedPurchase.currency)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Installments</p>
                        <p className="font-medium">{selectedPurchase.installmentMonths} months</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-sm mt-3">
                      <div>
                        <p className="text-xs text-muted-foreground">Interest Rate</p>
                        <p className="font-medium">{selectedPurchase.interestRate}%</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Late Penalty</p>
                        <p className="font-medium">{selectedPurchase.latePenaltyRate}%</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Currency</p>
                        <p className="font-medium">{selectedPurchase.currency}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Tabbed content for Customer / Property / History */}
                <Tabs defaultValue="customer" className="w-full">
                  <TabsList className="w-full grid grid-cols-3">
                    <TabsTrigger value="customer">Customer</TabsTrigger>
                    <TabsTrigger value="property">Property</TabsTrigger>
                    <TabsTrigger value="history">Payments</TabsTrigger>
                  </TabsList>

                  {/* Customer Tab */}
                  <TabsContent value="customer" className="space-y-2 mt-2">
                    {detailCustomer ? (
                      <>
                        {/* Customer Header */}
                        <div className="flex items-center gap-4">
                          <Avatar className="size-14">
                            <AvatarFallback className="bg-primary text-primary-foreground text-lg">
                              {detailCustomer.firstName[0]}{detailCustomer.lastName[0]}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-lg font-semibold">{detailCustomer.firstName} {detailCustomer.lastName}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="secondary">{detailCustomer.career}</Badge>
                              <span className="text-sm text-muted-foreground">Age: {detailCustomer.age}</span>
                            </div>
                          </div>
                        </div>

                        {/* Contact Info */}
                        <Card className="shadow-none border border-white rounded-sm">
                          <CardHeader>
                            <CardTitle className="text-sm font-medium flex items-center gap-2">
                              <User className="size-4" />
                              Contact Information
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            <div className="flex items-center gap-3">
                              <Phone className="size-4 text-muted-foreground" />
                              <span className="text-sm">{detailCustomer.phone}</span>
                            </div>
                            <div className="flex items-start gap-3">
                              <MapPin className="size-4 text-muted-foreground mt-0.5" />
                              <div>
                                <p className="text-sm">{detailCustomer.village}</p>
                                <p className="text-xs text-muted-foreground">
                                  {detailCustomer.district}, {detailCustomer.province}
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>

                        {/* Guarantor */}
                        {(detailCustomer.guarantorName || detailCustomer.guarantorPhone) && (
                          <Card className="shadow-none border border-white rounded-sm">
                            <CardHeader>
                              <CardTitle className="text-sm font-medium flex items-center gap-2">
                                <Shield className="size-4" />
                                Guarantor
                              </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2 text-sm">
                              {detailCustomer.guarantorName && (
                                <div className="flex justify-between">
                                  <span className="text-muted-foreground">Name</span>
                                  <span>{detailCustomer.guarantorName}</span>
                                </div>
                              )}
                              {detailCustomer.guarantorRelationship && (
                                <div className="flex justify-between">
                                  <span className="text-muted-foreground">Relationship</span>
                                  <span>{detailCustomer.guarantorRelationship}</span>
                                </div>
                              )}
                              {detailCustomer.guarantorPhone && (
                                <div className="flex justify-between">
                                  <span className="text-muted-foreground">Phone</span>
                                  <span>{detailCustomer.guarantorPhone}</span>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        )}

                        {/* Referrer */}
                        {(detailCustomer.referrerName || detailCustomer.referrerPhone) && (
                          <Card className="shadow-none border border-white rounded-sm">
                            <CardHeader>
                              <CardTitle className="text-sm font-medium flex items-center gap-2">
                                <UserPlus className="size-4" />
                                Referrer
                              </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2 text-sm">
                              {detailCustomer.referrerName && (
                                <div className="flex justify-between">
                                  <span className="text-muted-foreground">Name</span>
                                  <span>{detailCustomer.referrerName}</span>
                                </div>
                              )}
                              {detailCustomer.referrerPhone && (
                                <div className="flex justify-between">
                                  <span className="text-muted-foreground">Phone</span>
                                  <span>{detailCustomer.referrerPhone}</span>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        )}
                      </>
                    ) : (
                      <p className="text-sm text-muted-foreground text-center py-8">Customer not found</p>
                    )}
                  </TabsContent>

                  {/* Property Tab */}
                  <TabsContent value="property" className="space-y-2 mt-2">
                    {/* Project Details */}
                    {detailProject ? (
                      <Card className="shadow-none border border-white rounded-sm">
                        <CardHeader>
                          <CardTitle className="text-sm font-medium flex items-center gap-2">
                            <Building2 className="size-4" />
                            Project
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div>
                            <p className="font-semibold text-base">{detailProject.name}</p>
                            {detailProject.description && (
                              <p className="text-sm text-muted-foreground mt-1">{detailProject.description}</p>
                            )}
                          </div>
                          <Separator />
                          <div className="grid gap-2 text-sm">
                            <div className="flex items-start gap-3">
                              <MapPin className="size-4 text-muted-foreground mt-0.5" />
                              <div>
                                <p>{detailProject.village}</p>
                                <p className="text-xs text-muted-foreground">
                                  {detailProject.district}, {detailProject.province}
                                </p>
                              </div>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Status</span>
                              <Badge variant="secondary" className="capitalize">{detailProject.status.replace("_", " ")}</Badge>
                            </div>
                            {detailProject.googleMapLink && (
                              <div className="flex justify-between items-center">
                                <span className="text-muted-foreground">Google Map</span>
                                <a
                                  href={detailProject.googleMapLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-primary hover:underline flex items-center gap-1 text-sm"
                                >
                                  Open Map <ExternalLink className="size-3" />
                                </a>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ) : (
                      <p className="text-sm text-muted-foreground text-center py-4">Project not found</p>
                    )}

                    {/* Zone Details */}
                    {detailZone ? (
                      <Card className="shadow-none border border-white rounded-sm">
                        <CardHeader>
                          <CardTitle className="text-sm font-medium flex items-center gap-2">
                            <Layers className="size-4" />
                            Zone
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Zone Name</span>
                            <span className="font-medium">{detailZone.name}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Price per m²</span>
                            <span className="font-medium">{formatCurrency(detailZone.pricePerSqm, selectedPurchase.currency)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Total Zone Area</span>
                            <span>{detailZone.totalArea} m²</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Sold Area</span>
                            <span>{detailZone.soldArea} m²</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Available Area</span>
                            <span className="text-success">{detailZone.totalArea - detailZone.soldArea} m²</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Zone Status</span>
                            <Badge variant="secondary" className="capitalize">{detailZone.status.replace("_", " ")}</Badge>
                          </div>
                          <Separator className="my-2" />
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Purchased Area</span>
                            <span className="font-semibold">{selectedPurchase.totalArea} m²</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Purchase Price/m²</span>
                            <span className="font-semibold">{formatCurrency(selectedPurchase.pricePerSqm, selectedPurchase.currency)}</span>
                          </div>
                        </CardContent>
                      </Card>
                    ) : (
                      <p className="text-sm text-muted-foreground text-center py-4">Zone not found</p>
                    )}

                    {/* Sales Staff Info */}
                    <Card className="shadow-none border border-white rounded-sm">
                      <CardHeader>
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                          <Briefcase className="size-4" />
                          Staff Info
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Sales Staff</span>
                          <span>{detailStaff ? `${detailStaff.firstName} ${detailStaff.lastName}` : "Unknown"}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Created By</span>
                          <span>{detailCreatedBy ? `${detailCreatedBy.firstName} ${detailCreatedBy.lastName}` : "Unknown"}</span>
                        </div>
                        {detailApprovedBy && (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Approved By</span>
                            <div className="text-right">
                              <p>{detailApprovedBy.firstName} {detailApprovedBy.lastName}</p>
                              <p className="text-xs text-muted-foreground">{formatDate(selectedPurchase.approvedAt!)}</p>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </TabsContent>

                  {/* Payment History Tab */}
                  <TabsContent value="history" className="space-y-4 mt-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-medium">
                        Payment History ({selectedPurchase.payments.length})
                      </h4>
                      {canEdit && selectedPurchase.status === "ongoing" && selectedPurchase.approvalStatus === "approved" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setDetailOpen(false)
                            handleRecordPayment(enrichedPurchases.find(p => p.id === selectedPurchase.id)!)
                          }}
                        >
                          <Plus className="mr-1 size-3" />
                          Add Payment
                        </Button>
                      )}
                    </div>

                    {selectedPurchase.payments.length > 0 ? (
                      <div className="space-y-2">
                        {selectedPurchase.payments.map((payment, index) => (
                          <Card key={payment.id} className="shadow-none border border-white rounded-sm">
                            <CardContent className="pt-4 pb-4">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-xs text-muted-foreground">Payment #{index + 1}</span>
                                <span className="text-xs text-muted-foreground font-mono">{payment.receiptNumber}</span>
                              </div>
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="font-semibold">{formatCurrency(payment.amount, payment.currency)}</p>
                                  <p className="text-xs text-muted-foreground mt-1">
                                    {formatDate(payment.paymentDate)}
                                  </p>
                                </div>
                                <Badge variant="secondary" className="capitalize">
                                  {payment.method.replace("_", " ")}
                                </Badge>
                              </div>
                              {payment.note && (
                                <p className="text-xs text-muted-foreground mt-2 border-t pt-2">{payment.note}</p>
                              )}
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <CreditCard className="size-8 mx-auto text-muted-foreground mb-2" />
                        <p className="text-sm text-muted-foreground">No payments recorded yet.</p>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </div>
            </SheetContent>
          </Sheet>
        )
      })()}

      {/* Rejection Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Purchase</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting this purchase. This will be visible to the creator.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Textarea
              placeholder="Enter rejection reason..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              rows={4}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleRejectPurchase}
              disabled={!rejectionReason.trim()}
            >
              Reject Purchase
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
