
import { useMemo } from "react"
import {
  Users,
  DollarSign,
  MapPin,
  Clock,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  AlertCircle,
  CheckCircle,
  XCircle,
} from "lucide-react"
import { Link } from "react-router"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card"
import { Button } from "~/components/ui/button"
import { Badge } from "~/components/ui/badge"
import { Progress } from "~/components/ui/progress"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table"
import { AppHeader } from "~/components/app-header"
import { useData } from "~/lib/data-store"
import { useAuth } from "~/lib/auth-context"
import { formatCurrency, formatCompactNumber, formatDate, calculateTotalPaid, calculateRemainingBalance, calculateTransactionTotal } from "~/lib/currency"
import { cn } from "~/lib/utils"

export default function DashboardPage() {
  const { customers, staff, projects, purchases, transactions, approvePurchase, rejectPurchase, approveProject, rejectProject, getStaff, hasPermission } = useData()
  const { user } = useAuth()

  const canApprove = user
    ? hasPermission(user.roleId, "projects", "approve") || hasPermission(user.roleId, "purchases", "approve")
    : false

  // Calculate stats
  const stats = useMemo(() => {
    const totalCustomers = customers.length
    const totalRevenue = transactions
      .filter(t => t.type === "income")
      .reduce((sum, t) => sum + calculateTransactionTotal(t.items), 0)
    const activeProjects = projects.filter(p => p.status === "open" && p.approvalStatus === "approved").length
    const pendingApprovals = projects.filter(p => p.approvalStatus === "pending").length +
      purchases.filter(p => p.approvalStatus === "pending").length

    return {
      totalCustomers,
      totalRevenue,
      activeProjects,
      pendingApprovals,
      customersTrend: 12.5,
      revenueTrend: 8.2,
      projectsTrend: 0,
      approvalsTrend: 0,
    }
  }, [customers, projects, purchases, transactions])

  // Pending approvals
  const pendingApprovals = useMemo(() => {
    const pendingProjects = projects
      .filter(p => p.approvalStatus === "pending")
      .map(p => ({
        id: p.id,
        type: "project" as const,
        name: p.name,
        createdBy: getStaff(p.createdBy),
        createdAt: p.createdAt,
        description: `${p.village}, ${p.district}`,
      }))

    const pendingPurchases = purchases
      .filter(p => p.approvalStatus === "pending")
      .map(p => {
        const customer = customers.find(c => c.id === p.customerId)
        const project = projects.find(proj => proj.id === p.projectId)
        return {
          id: p.id,
          type: "purchase" as const,
          name: customer ? `${customer.firstName} ${customer.lastName}` : "Unknown",
          createdBy: getStaff(p.createdBy),
          createdAt: p.createdAt,
          description: `${project?.name || "Unknown"} - ${formatCurrency(p.totalPrice, p.currency)}`,
        }
      })

    return [...pendingProjects, ...pendingPurchases]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5)
  }, [projects, purchases, customers, getStaff])

  // Handle approvals from dashboard
  const handleQuickApprove = (item: typeof pendingApprovals[0]) => {
    const manager = staff.find(s => s.roleId === "role-manager" && s.status === "active")
    if (!manager) return

    if (item.type === "project") {
      approveProject(item.id, manager.id)
    } else {
      approvePurchase(item.id, manager.id)
    }
  }

  // Recent purchases (approved only)
  const recentPurchases = useMemo(() => {
    return [...purchases]
      .filter(p => p.approvalStatus === "approved")
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5)
      .map(purchase => {
        const customer = customers.find(c => c.id === purchase.customerId)
        const project = projects.find(p => p.id === purchase.projectId)
        const zone = project?.zones.find(z => z.id === purchase.zoneId)
        const paid = calculateTotalPaid(purchase.payments)
        const progress = (paid / purchase.totalPrice) * 100

        return {
          ...purchase,
          customerName: customer ? `${customer.firstName} ${customer.lastName}` : "Unknown",
          projectName: project?.name || "Unknown",
          zoneName: zone?.name || "Unknown",
          paid,
          progress,
        }
      })
  }, [purchases, customers, projects])

  // Late payments
  const latePayments = useMemo(() => {
    return purchases
      .filter(p => p.status === "late" && p.approvalStatus === "approved")
      .map(purchase => {
        const customer = customers.find(c => c.id === purchase.customerId)
        const remaining = calculateRemainingBalance(purchase.totalPrice, purchase.payments)
        return {
          ...purchase,
          customerName: customer ? `${customer.firstName} ${customer.lastName}` : "Unknown",
          remaining,
        }
      })
  }, [purchases, customers])

  // Project progress (approved projects only)
  const projectProgress = useMemo(() => {
    return projects
      .filter(p => p.status === "open" && p.approvalStatus === "approved")
      .map(project => {
        const totalArea = project.zones.reduce((sum, z) => sum + z.totalArea, 0)
        const soldArea = project.zones.reduce((sum, z) => sum + z.soldArea, 0)
        const progress = totalArea > 0 ? (soldArea / totalArea) * 100 : 0

        return {
          ...project,
          totalArea,
          soldArea,
          progress,
        }
      })
  }, [projects])

  const canViewCustomers = user ? hasPermission(user.roleId, "customers", "view") : false
  const canViewProjects = user ? hasPermission(user.roleId, "projects", "view") : false
  const canViewPurchases = user ? hasPermission(user.roleId, "purchases", "view") : false
  const canViewFinance = user ? hasPermission(user.roleId, "finance", "view") : false

  const statCards = [
    ...(canViewCustomers ? [{
      title: "Total Customers",
      value: stats.totalCustomers,
      trend: stats.customersTrend,
      icon: Users,
      href: "/customers",
    }] : []),
    ...(canViewFinance ? [{
      title: "Total Revenue",
      value: formatCompactNumber(stats.totalRevenue),
      trend: stats.revenueTrend,
      icon: DollarSign,
      href: "/finance",
      suffix: " KIP",
    }] : []),
    ...(canViewProjects ? [{
      title: "Active Projects",
      value: stats.activeProjects,
      trend: stats.projectsTrend,
      icon: MapPin,
      href: "/projects",
    }] : []),
    ...(canApprove ? [{
      title: "Pending Approvals",
      value: stats.pendingApprovals,
      trend: stats.approvalsTrend,
      icon: Clock,
      isWarning: stats.pendingApprovals > 0,
    }] : []),
  ]

  return (
    <>
      <AppHeader breadcrumbs={[{ label: "Dashboard" }]} />
      <div className="flex flex-1 flex-col gap-6 p-6">
        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {statCards.map((stat) => (
            <Card key={stat.title} className={cn("relative overflow-hidden", stat.isWarning && "border-warning/50")}>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <stat.icon className={cn("size-4", stat.isWarning ? "text-warning" : "text-muted-foreground")} />
              </CardHeader>
              <CardContent className="-mt-4">
                <div className={cn("text-2xl font-bold", stat.isWarning && "text-warning")}>
                  {stat.value}
                  {stat.suffix && <span className="text-sm font-normal text-muted-foreground">{stat.suffix}</span>}
                </div>
                <div className="mt-1 flex items-center gap-1 text-xs">
                  {stat.trend > 0 ? (
                    <>
                      <TrendingUp className="size-3 text-success" />
                      <span className="text-success">+{stat.trend}%</span>
                    </>
                  ) : stat.trend < 0 ? (
                    <>
                      <TrendingDown className="size-3 text-destructive" />
                      <span className="text-destructive">{stat.trend}%</span>
                    </>
                  ) : (
                    <span className="text-muted-foreground">No change</span>
                  )}
                  <span className="text-muted-foreground">from last month</span>
                </div>
                {stat.href && (
                  <Link
                    href={stat.href}
                    className="absolute inset-0"
                    aria-label={`View ${stat.title}`}
                  />
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Pending Approvals */}
        {canApprove && pendingApprovals.length > 0 && (
          <Card className="border-warning/50 bg-warning/5">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-warning">
                  <AlertCircle className="size-5" />
                  Pending Approvals
                </CardTitle>
                <CardDescription>
                  Items awaiting manager review
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" asChild>
                  <Link to="/projects?approval=pending">
                    Projects
                  </Link>
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <Link to="/purchases?status=pending_approval">
                    Purchases
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Details</TableHead>
                    <TableHead>Created By</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingApprovals.map((item) => (
                    <TableRow key={`${item.type}-${item.id}`}>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {item.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {item.description}
                      </TableCell>
                      <TableCell className="text-sm">
                        {item.createdBy ? `${item.createdBy.firstName} ${item.createdBy.lastName}` : "Unknown"}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-8 text-success hover:bg-success/10"
                            onClick={() => handleQuickApprove(item)}
                          >
                            <CheckCircle className="size-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            asChild
                          >
                            <Link to={item.type === "project" ? "/projects" : "/purchases"}>
                              Review
                            </Link>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Recent Purchases */}
          {canViewPurchases && <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Recent Purchases</CardTitle>
                <CardDescription>Latest approved land purchases</CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/purchases">
                  View all
                  <ArrowRight className="ml-1 size-4" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Progress</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentPurchases.map((purchase) => (
                    <TableRow key={purchase.id}>
                      <TableCell className="font-medium">
                        {purchase.customerName}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">{purchase.projectName}</div>
                        <div className="text-xs text-muted-foreground">{purchase.zoneName}</div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={purchase.progress} className="h-2 w-16" />
                          <span className="text-xs text-muted-foreground">
                            {purchase.progress.toFixed(0)}%
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            purchase.status === "completed"
                              ? "default"
                              : purchase.status === "late"
                                ? "destructive"
                                : "secondary"
                          }
                        >
                          {purchase.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                  {recentPurchases.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground">
                        No approved purchases yet
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>}

          {/* Project Progress */}
          {canViewProjects && <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Project Progress</CardTitle>
                <CardDescription>Active project sales overview</CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/projects">
                  View all
                  <ArrowRight className="ml-1 size-4" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {projectProgress.map((project) => (
                <div key={project.id} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{project.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {project.zones.length} zones
                      </p>
                    </div>
                    <div className="text-right text-sm">
                      <p className="font-medium">{project.progress.toFixed(0)}% sold</p>
                      <p className="text-xs text-muted-foreground">
                        {project.soldArea.toLocaleString()} / {project.totalArea.toLocaleString()} m²
                      </p>
                    </div>
                  </div>
                  <Progress value={project.progress} className="h-2" />
                </div>
              ))}
              {projectProgress.length === 0 && (
                <p className="text-center text-muted-foreground">
                  No active approved projects
                </p>
              )}
            </CardContent>
          </Card>}
        </div>

        {/* Late Payments Alert */}
        {canViewPurchases && latePayments.length > 0 && (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-destructive">
                <Clock className="size-5" />
                Late Payments Alert
              </CardTitle>
              <CardDescription>
                {latePayments.length} customer{latePayments.length > 1 ? "s" : ""} with overdue payments
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Total Price</TableHead>
                    <TableHead>Remaining</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {latePayments.map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell className="font-medium">
                        {payment.customerName}
                      </TableCell>
                      <TableCell>{formatCurrency(payment.totalPrice, payment.currency)}</TableCell>
                      <TableCell className="text-destructive font-medium">
                        {formatCurrency(payment.remaining, payment.currency)}
                      </TableCell>
                      <TableCell>
                        <Button variant="outline" size="sm" asChild>
                          <Link to={`/purchases?id=${payment.id}`}>
                            View Details
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  )
}
