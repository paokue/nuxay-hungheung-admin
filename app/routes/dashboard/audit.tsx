
import { useState, useMemo } from "react"
import { useData } from "~/lib/data-store"
import { AppHeader } from "~/components/app-header"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import { Badge } from "~/components/ui/badge"
import {
  Search,
  History,
  Plus,
  Pencil,
  Trash2,
  CheckCircle,
  XCircle,
  Eye,
  ChevronLeft,
  ChevronRight,
  Filter,
  Calendar,
  User,
  FileText,
} from "lucide-react"
import type { AuditAction, AuditModule } from "~/types"

// Action configuration
const actionConfig: Record<AuditAction, { label: string; icon: typeof Plus; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  create: { label: "Create", icon: Plus, variant: "default" },
  update: { label: "Update", icon: Pencil, variant: "secondary" },
  delete: { label: "Delete", icon: Trash2, variant: "destructive" },
  approve: { label: "Approve", icon: CheckCircle, variant: "default" },
  reject: { label: "Reject", icon: XCircle, variant: "destructive" },
}

// Module configuration
const moduleConfig: Record<AuditModule, { label: string; color: string }> = {
  customer: { label: "Customer", color: "bg-blue-500/10 text-blue-500" },
  staff: { label: "Staff", color: "bg-purple-500/10 text-purple-500" },
  project: { label: "Project", color: "bg-green-500/10 text-green-500" },
  zone: { label: "Zone", color: "bg-emerald-500/10 text-emerald-500" },
  purchase: { label: "Purchase", color: "bg-orange-500/10 text-orange-500" },
  payment: { label: "Payment", color: "bg-yellow-500/10 text-yellow-500" },
  transaction: { label: "Transaction", color: "bg-pink-500/10 text-pink-500" },
  role: { label: "Role", color: "bg-indigo-500/10 text-indigo-500" },
}

const ITEMS_PER_PAGE = 15

export default function AuditLogPage() {
  const { auditLogs, staff } = useData()
  const [searchTerm, setSearchTerm] = useState("")
  const [actionFilter, setActionFilter] = useState<string>("all")
  const [moduleFilter, setModuleFilter] = useState<string>("all")
  const [dateFilter, setDateFilter] = useState<string>("all")
  const [currentPage, setCurrentPage] = useState(1)
  const [expandedRow, setExpandedRow] = useState<string | null>(null)

  // Get unique actions and modules from logs
  const uniqueActions = useMemo(() => {
    const actions = new Set(auditLogs.map(log => log.action))
    return Array.from(actions)
  }, [auditLogs])

  const uniqueModules = useMemo(() => {
    const modules = new Set(auditLogs.map(log => log.module))
    return Array.from(modules)
  }, [auditLogs])

  // Filter and sort logs
  const filteredLogs = useMemo(() => {
    let filtered = [...auditLogs]

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(
        log =>
          log.userName.toLowerCase().includes(term) ||
          log.recordId.toLowerCase().includes(term) ||
          log.action.toLowerCase().includes(term) ||
          log.module.toLowerCase().includes(term)
      )
    }

    // Action filter
    if (actionFilter !== "all") {
      filtered = filtered.filter(log => log.action === actionFilter)
    }

    // Module filter
    if (moduleFilter !== "all") {
      filtered = filtered.filter(log => log.module === moduleFilter)
    }

    // Date filter
    if (dateFilter !== "all") {
      const now = new Date()
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      
      filtered = filtered.filter(log => {
        const logDate = new Date(log.timestamp)
        
        switch (dateFilter) {
          case "today":
            return logDate >= today
          case "week":
            const weekAgo = new Date(today)
            weekAgo.setDate(weekAgo.getDate() - 7)
            return logDate >= weekAgo
          case "month":
            const monthAgo = new Date(today)
            monthAgo.setMonth(monthAgo.getMonth() - 1)
            return logDate >= monthAgo
          default:
            return true
        }
      })
    }

    // Sort by timestamp descending (newest first)
    filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())

    return filtered
  }, [auditLogs, searchTerm, actionFilter, moduleFilter, dateFilter])

  // Pagination
  const totalPages = Math.ceil(filteredLogs.length / ITEMS_PER_PAGE)
  const paginatedLogs = filteredLogs.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )

  // Stats
  const stats = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    const todayLogs = auditLogs.filter(log => new Date(log.timestamp) >= today)
    const createActions = auditLogs.filter(log => log.action === "create").length
    const updateActions = auditLogs.filter(log => log.action === "update").length
    const deleteActions = auditLogs.filter(log => log.action === "delete").length

    return {
      total: auditLogs.length,
      today: todayLogs.length,
      creates: createActions,
      updates: updateActions,
      deletes: deleteActions,
    }
  }, [auditLogs])

  // Format date/time
  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString)
    return {
      date: date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }),
      time: date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
    }
  }

  // Format JSON for display
  const formatJson = (obj: Record<string, unknown> | undefined) => {
    if (!obj) return null
    return JSON.stringify(obj, null, 2)
  }

  return (
    <>
      <AppHeader />
      <div className="flex flex-1 flex-col gap-6 p-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Audit Log</h1>
            <p className="text-muted-foreground">Track all system activities and changes</p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Entries</CardTitle>
              <History className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Today</CardTitle>
              <Calendar className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.today}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Creates</CardTitle>
              <Plus className="size-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.creates}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Updates</CardTitle>
              <Pencil className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.updates}</div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search by user, record ID, action..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value)
                    setCurrentPage(1)
                  }}
                  className="pl-9"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Select
                  value={actionFilter}
                  onValueChange={(value) => {
                    setActionFilter(value)
                    setCurrentPage(1)
                  }}
                >
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="All Actions" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Actions</SelectItem>
                    {uniqueActions.map((action) => (
                      <SelectItem key={action} value={action}>
                        {actionConfig[action]?.label || action}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={moduleFilter}
                  onValueChange={(value) => {
                    setModuleFilter(value)
                    setCurrentPage(1)
                  }}
                >
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="All Modules" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Modules</SelectItem>
                    {uniqueModules.map((module) => (
                      <SelectItem key={module} value={module}>
                        {moduleConfig[module]?.label || module}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={dateFilter}
                  onValueChange={(value) => {
                    setDateFilter(value)
                    setCurrentPage(1)
                  }}
                >
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="All Time" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Time</SelectItem>
                    <SelectItem value="today">Today</SelectItem>
                    <SelectItem value="week">Last 7 Days</SelectItem>
                    <SelectItem value="month">Last 30 Days</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Audit Log Table */}
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[180px]">Timestamp</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Module</TableHead>
                  <TableHead>Record ID</TableHead>
                  <TableHead className="text-right">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedLogs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 text-center">
                      <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        <History className="size-8" />
                        <p>No audit logs found</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedLogs.map((log) => {
                    const { date, time } = formatDateTime(log.timestamp)
                    const action = actionConfig[log.action]
                    const module = moduleConfig[log.module]
                    const ActionIcon = action?.icon || FileText
                    const isExpanded = expandedRow === log.id

                    return (
                      <>
                        <TableRow key={log.id} className="group">
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="font-medium">{date}</span>
                              <span className="text-xs text-muted-foreground">{time}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="flex size-8 items-center justify-center rounded-full bg-muted">
                                <User className="size-4 text-muted-foreground" />
                              </div>
                              <span className="font-medium">{log.userName}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={action?.variant || "outline"} className="gap-1">
                              <ActionIcon className="size-3" />
                              {action?.label || log.action}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={module?.color || ""}>
                              {module?.label || log.module}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <code className="text-xs bg-muted px-2 py-1 rounded">
                              {log.recordId}
                            </code>
                          </TableCell>
                          <TableCell className="text-right">
                            {(log.oldValue || log.newValue) && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setExpandedRow(isExpanded ? null : log.id)}
                              >
                                <Eye className="size-4" />
                                <span className="ml-1">{isExpanded ? "Hide" : "View"}</span>
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                        {isExpanded && (log.oldValue || log.newValue) && (
                          <TableRow>
                            <TableCell colSpan={6} className="bg-muted/30 p-4">
                              <div className="grid gap-4 md:grid-cols-2">
                                {log.oldValue && (
                                  <div>
                                    <p className="text-sm font-medium mb-2 text-muted-foreground">Previous Value</p>
                                    <pre className="text-xs bg-background p-3 rounded-lg overflow-auto max-h-48 border">
                                      {formatJson(log.oldValue)}
                                    </pre>
                                  </div>
                                )}
                                {log.newValue && (
                                  <div>
                                    <p className="text-sm font-medium mb-2 text-muted-foreground">New Value</p>
                                    <pre className="text-xs bg-background p-3 rounded-lg overflow-auto max-h-48 border">
                                      {formatJson(log.newValue)}
                                    </pre>
                                  </div>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} to{" "}
              {Math.min(currentPage * ITEMS_PER_PAGE, filteredLogs.length)} of{" "}
              {filteredLogs.length} entries
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="size-4" />
                Previous
              </Button>
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum: number
                  if (totalPages <= 5) {
                    pageNum = i + 1
                  } else if (currentPage <= 3) {
                    pageNum = i + 1
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i
                  } else {
                    pageNum = currentPage - 2 + i
                  }
                  return (
                    <Button
                      key={pageNum}
                      variant={currentPage === pageNum ? "default" : "outline"}
                      size="sm"
                      className="w-9"
                      onClick={() => setCurrentPage(pageNum)}
                    >
                      {pageNum}
                    </Button>
                  )
                })}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                Next
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
