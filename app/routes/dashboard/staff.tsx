
import { useState, useMemo } from "react"
import { Link } from "react-router"
import {
  Plus,
  Search,
  MoreHorizontal,
  Edit,
  Trash2,
  Filter,
  DollarSign,
  TrendingUp,
  Users,
  UserCheck,
  Shield,
} from "lucide-react"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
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
  DropdownMenuSeparator,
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog"
import { Badge } from "~/components/ui/badge"
import { Avatar, AvatarFallback } from "~/components/ui/avatar"
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card"
import { AppHeader } from "~/components/app-header"
import { StaffForm } from "~/components/staff/staff-form"
import { useData } from "~/lib/data-store"
import { formatCurrency, formatDate } from "~/lib/currency"
import { toast } from "sonner"
import type { Staff, StaffStatus } from "~/types"

const salaryTypeLabels = {
  fixed: "Fixed",
  commission: "Commission",
  hybrid: "Hybrid",
}

export default function StaffPage() {
  const { staff, purchases, roles, getRole, addStaff, updateStaff, deleteStaff } = useData()

  // UI State
  const [search, setSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<string>("all")

  // Modal State
  const [formOpen, setFormOpen] = useState(false)
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null)

  // Calculate stats
  const stats = useMemo(() => {
    const totalStaff = staff.length
    const activeStaff = staff.filter((s) => s.status === "active").length
    const salesRole = roles.find(r => r.name === "Sales")
    const salesStaff = salesRole
      ? staff.filter((s) => s.roleId === salesRole.id).length
      : 0
    const totalSalary = staff
      .filter((s) => s.status === "active")
      .reduce((sum, s) => sum + s.baseSalary, 0)

    return { totalStaff, activeStaff, salesStaff, totalSalary }
  }, [staff, roles])

  // Calculate performance metrics
  const staffPerformance = useMemo(() => {
    const performanceMap: Record<string, { salesCount: number; revenue: number }> = {}

    purchases.forEach((purchase) => {
      if (!performanceMap[purchase.staffId]) {
        performanceMap[purchase.staffId] = { salesCount: 0, revenue: 0 }
      }
      performanceMap[purchase.staffId].salesCount++
      performanceMap[purchase.staffId].revenue += purchase.totalPrice
    })

    return performanceMap
  }, [purchases])

  // Filter staff
  const filteredStaff = useMemo(() => {
    return staff.filter((member) => {
      const matchesSearch =
        search === "" ||
        `${member.firstName} ${member.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
        member.email.toLowerCase().includes(search.toLowerCase())

      const matchesRole = roleFilter === "all" || member.roleId === roleFilter
      const matchesStatus = statusFilter === "all" || member.status === statusFilter

      return matchesSearch && matchesRole && matchesStatus
    })
  }, [staff, search, roleFilter, statusFilter])

  // CRUD Handlers
  const handleAddStaff = () => {
    setSelectedStaff(null)
    setFormOpen(true)
  }

  const handleEditStaff = (member: Staff) => {
    setSelectedStaff(member)
    setFormOpen(true)
  }

  const handleDeleteStaff = (member: Staff) => {
    deleteStaff(member.id)
    toast.success(`Staff "${member.firstName} ${member.lastName}" deleted`)
  }

  const handleFormSubmit = (data: Omit<Staff, "id" | "createdAt" | "updatedAt">) => {
    if (selectedStaff) {
      updateStaff(selectedStaff.id, data)
      toast.success(`Staff "${data.firstName} ${data.lastName}" updated`)
    } else {
      addStaff(data)
      toast.success(`Staff "${data.firstName} ${data.lastName}" added`)
    }
  }

  const statCards = [
    { title: "Total Staff", value: stats.totalStaff, icon: Users },
    { title: "Active Staff", value: stats.activeStaff, icon: UserCheck },
    { title: "Sales Team", value: stats.salesStaff, icon: TrendingUp },
    {
      title: "Monthly Salaries",
      value: formatCurrency(stats.totalSalary, "KIP"),
      icon: DollarSign,
      isLarge: true,
    },
  ]

  return (
    <>
      <AppHeader
        breadcrumbs={[{ label: "Management", href: "#" }, { label: "Staff" }]}
      />

      <div className="flex flex-1 flex-col gap-6 p-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Staff Management</h1>
            <p className="text-sm text-muted-foreground">
              Manage staff members, roles, and salary information.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" asChild>
              <Link to="/staff/roles">
                <Shield className="size-4" />
                Manage Roles
              </Link>
            </Button>
            <Button onClick={handleAddStaff}>
              <Plus className="size-4" />
              Add Staff
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {statCards.map((stat) => (
            <Card key={stat.title} className="py-3 px-2 rounded-md">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <stat.icon className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className={stat.isLarge ? "text-lg font-bold" : "text-2xl font-bold"}>
                  {stat.value}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="size-4 text-muted-foreground" />
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="All Roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                {roles.map((role) => (
                  <SelectItem key={role.id} value={role.id}>
                    {role.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Table */}
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Staff Member</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Salary</TableHead>
                <TableHead>Performance</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Join Date</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredStaff.length > 0 ? (
                filteredStaff.map((member) => {
                  const initials = `${member.firstName[0]}${member.lastName[0]}`.toUpperCase()
                  const performance = staffPerformance[member.id] || {
                    salesCount: 0,
                    revenue: 0,
                  }
                  const role = getRole(member.roleId)
                  const isSales = role?.name === "Sales"

                  return (
                    <TableRow key={member.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="size-9">
                            <AvatarFallback
                              className={`text-sm ${member.status === "active"
                                ? "bg-primary/10 text-primary"
                                : "bg-muted text-muted-foreground"
                                }`}
                            >
                              {initials}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">
                              {member.firstName} {member.lastName}
                            </p>
                            <p className="text-xs text-muted-foreground">{member.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            role?.name === "Super Admin"
                              ? "default"
                              : role?.name === "Manager"
                                ? "default"
                                : role?.name === "Finance"
                                  ? "secondary"
                                  : "outline"
                          }
                          className={
                            role?.name === "Super Admin"
                              ? "bg-primary text-primary-foreground"
                              : role?.name === "Manager"
                                ? "bg-success/20 text-success border-success/30"
                                : ""
                          }
                        >
                          {role?.name || "Unknown"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="text-sm font-medium">
                            {salaryTypeLabels[member.salaryType]}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {member.baseSalary > 0 &&
                              `${formatCurrency(member.baseSalary, "KIP")}/mo`}
                            {member.baseSalary > 0 && member.commissionRate > 0 && " + "}
                            {member.commissionRate > 0 && `${member.commissionRate}% comm`}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        {isSales ? (
                          <div>
                            <p className="text-sm">
                              {performance.salesCount} sale{performance.salesCount !== 1 ? "s" : ""}
                            </p>
                            {performance.revenue > 0 && (
                              <p className="text-xs text-muted-foreground">
                                {formatCurrency(performance.revenue, "KIP")}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={member.status === "active" ? "default" : "secondary"}
                          className={
                            member.status === "active"
                              ? "bg-success/10 text-success border-success/20"
                              : ""
                          }
                        >
                          {member.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">{formatDate(member.joinDate)}</TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="size-8">
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleEditStaff(member)}>
                              <Edit className="size-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <DropdownMenuItem
                                  className="text-destructive"
                                  onSelect={(e) => e.preventDefault()}
                                >
                                  <Trash2 className="size-4" />
                                  Delete
                                </DropdownMenuItem>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete Staff</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to delete {member.firstName}{" "}
                                    {member.lastName}? This action cannot be undone.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleDeleteStaff(member)}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                  >
                                    Delete
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center">
                    <p className="text-muted-foreground">
                      {search || roleFilter !== "all" || statusFilter !== "all"
                        ? "No staff members match your search criteria."
                        : "No staff members yet. Add your first staff member to get started."}
                    </p>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Form Modal */}
      <StaffForm
        open={formOpen}
        onOpenChange={setFormOpen}
        staff={selectedStaff}
        onSubmit={handleFormSubmit}
      />
    </>
  )
}
