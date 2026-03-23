
import { useState, useMemo } from "react"
import { Plus, Search, MoreHorizontal, Eye, Edit, Trash2, Filter } from "lucide-react"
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
import { Badge } from "~/components/ui/badge"
import { Avatar, AvatarFallback } from "~/components/ui/avatar"
import { AppHeader } from "~/components/app-header"
import { CustomerForm } from "~/components/customers/customer-form"
import { CustomerDetail } from "~/components/customers/customer-detail"
import { useData } from "~/lib/data-store"
import { formatDate } from "~/lib/currency"
import { toast } from "sonner"
import { useAuth } from "~/lib/auth-context"
import type { Customer } from "~/types"

const PAGE_SIZES = [10, 25, 50]

export default function CustomersPage() {
  const { customers, purchases, addCustomer, updateCustomer, deleteCustomer, hasPermission } = useData()
  const { user } = useAuth()

  const canCreate = user ? hasPermission(user.roleId, "customers", "create") : false
  const canEdit = user ? hasPermission(user.roleId, "customers", "edit") : false
  const canDelete = user ? hasPermission(user.roleId, "customers", "delete") : false

  // UI State
  const [search, setSearch] = useState("")
  const [provinceFilter, setProvinceFilter] = useState<string>("all")
  const [pageSize, setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)

  // Modal State
  const [formOpen, setFormOpen] = useState(false)
  const [detailOpen, setDetailOpen] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)

  // Get unique provinces for filter
  const provinces = useMemo(() => {
    const uniqueProvinces = [...new Set(customers.map(c => c.province))]
    return uniqueProvinces.sort()
  }, [customers])

  // Filter and search customers
  const filteredCustomers = useMemo(() => {
    return customers.filter(customer => {
      const matchesSearch =
        search === "" ||
        `${customer.firstName} ${customer.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
        customer.phone.includes(search)

      const matchesProvince =
        provinceFilter === "all" || customer.province === provinceFilter

      return matchesSearch && matchesProvince
    })
  }, [customers, search, provinceFilter])

  // Pagination
  const totalPages = Math.ceil(filteredCustomers.length / pageSize)
  const paginatedCustomers = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return filteredCustomers.slice(start, start + pageSize)
  }, [filteredCustomers, currentPage, pageSize])

  // Reset to page 1 when filters change
  const handleSearchChange = (value: string) => {
    setSearch(value)
    setCurrentPage(1)
  }

  const handleProvinceChange = (value: string) => {
    setProvinceFilter(value)
    setCurrentPage(1)
  }

  // CRUD Handlers
  const handleAddCustomer = () => {
    setSelectedCustomer(null)
    setFormOpen(true)
  }

  const handleEditCustomer = (customer: Customer) => {
    setSelectedCustomer(customer)
    setDetailOpen(false)
    setFormOpen(true)
  }

  const handleViewCustomer = (customer: Customer) => {
    setSelectedCustomer(customer)
    setDetailOpen(true)
  }

  const handleDeleteCustomer = (customer: Customer) => {
    deleteCustomer(customer.id)
    setDetailOpen(false)
    toast.success(`Customer "${customer.firstName} ${customer.lastName}" deleted`)
  }

  const handleFormSubmit = (data: Omit<Customer, "id" | "createdAt" | "updatedAt">) => {
    if (selectedCustomer) {
      updateCustomer(selectedCustomer.id, data)
      toast.success(`Customer "${data.firstName} ${data.lastName}" updated`)
    } else {
      addCustomer(data)
      toast.success(`Customer "${data.firstName} ${data.lastName}" added`)
    }
  }

  return (
    <>
      <AppHeader
        breadcrumbs={[
          { label: "Management", href: "#" },
          { label: "Customers" },
        ]}
      />

      <div className="flex flex-1 flex-col gap-4 p-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Customers</h1>
            <p className="text-sm text-muted-foreground">
              Manage customer information and view their purchase history.
            </p>
          </div>
          {canCreate && (
            <Button onClick={handleAddCustomer}>
              <Plus className="size-4" />
              Add Customer
            </Button>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by name or phone..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="size-4 text-muted-foreground" />
            <Select value={provinceFilter} onValueChange={handleProvinceChange}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="All Provinces" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Provinces</SelectItem>
                {provinces.map((province) => (
                  <SelectItem key={province} value={province}>
                    {province}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Results Info */}
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Showing {paginatedCustomers.length} of {filteredCustomers.length} customers
          </span>
          <Select
            value={pageSize.toString()}
            onValueChange={(v) => {
              setPageSize(Number(v))
              setCurrentPage(1)
            }}
          >
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZES.map((size) => (
                <SelectItem key={size} value={size.toString()}>
                  {size} per page
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Referrer</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedCustomers.length > 0 ? (
                paginatedCustomers.map((customer) => {
                  const initials = `${customer.firstName[0]}${customer.lastName[0]}`.toUpperCase()
                  const purchaseCount = purchases.filter(p => p.customerId === customer.id).length

                  return (
                    <TableRow
                      key={customer.id}
                      className="cursor-pointer"
                      onClick={() => handleViewCustomer(customer)}
                    >
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="size-9">
                            <AvatarFallback className="bg-primary/10 text-primary text-sm">
                              {initials}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">
                              {customer.firstName} {customer.lastName}
                            </p>
                            <p className="text-xs text-muted-foreground">{customer.career}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{customer.phone}</TableCell>
                      <TableCell>
                        <div>
                          <p className="text-sm">{customer.district}</p>
                          <p className="text-xs text-muted-foreground">{customer.province}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        {customer.referrerName ? (
                          <div>
                            <p className="text-sm">{customer.referrerName}</p>
                            <p className="text-xs text-muted-foreground">{customer.referrerPhone}</p>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="text-sm">{formatDate(customer.createdAt)}</span>
                          {purchaseCount > 0 && (
                            <Badge variant="secondary" className="text-xs">
                              {purchaseCount} purchase{purchaseCount > 1 ? "s" : ""}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button variant="ghost" size="icon" className="size-8">
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={(e) => {
                              e.stopPropagation()
                              handleViewCustomer(customer)
                            }}>
                              <Eye className="size-4" />
                              View Details
                            </DropdownMenuItem>
                            {canEdit && (
                              <DropdownMenuItem onClick={(e) => {
                                e.stopPropagation()
                                handleEditCustomer(customer)
                              }}>
                                <Edit className="size-4" />
                                Edit
                              </DropdownMenuItem>
                            )}
                            {canDelete && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="text-destructive"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleDeleteCustomer(customer)
                                  }}
                                >
                                  <Trash2 className="size-4" />
                                  Delete
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center">
                    <p className="text-muted-foreground">
                      {search || provinceFilter !== "all"
                        ? "No customers match your search criteria."
                        : "No customers yet. Add your first customer to get started."}
                    </p>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => p - 1)}
            >
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </div>

      {/* Modals */}
      <CustomerForm
        open={formOpen}
        onOpenChange={setFormOpen}
        customer={selectedCustomer}
        onSubmit={handleFormSubmit}
      />

      <CustomerDetail
        open={detailOpen}
        onOpenChange={setDetailOpen}
        customer={selectedCustomer}
        purchases={purchases}
        onEdit={canEdit ? () => selectedCustomer && handleEditCustomer(selectedCustomer) : undefined}
        onDelete={canDelete ? () => selectedCustomer && handleDeleteCustomer(selectedCustomer) : undefined}
      />
    </>
  )
}
