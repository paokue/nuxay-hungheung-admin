
import { useState, useMemo } from "react"
import {
  Plus,
  Search,
  MoreHorizontal,
  Edit,
  Trash2,
  Filter,
  TrendingUp,
  TrendingDown,
  DollarSign,
  ArrowUpRight,
  ArrowDownLeft,
  Eye,
  Calendar,
  Tag,
  FileText,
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { Separator } from "~/components/ui/separator"
import { Badge } from "~/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card"
import { AppHeader } from "~/components/app-header"
import { TransactionForm } from "~/components/finance/transaction-form"
import { useData } from "~/lib/data-store"
import { formatCurrency, formatDate, calculateTransactionTotal } from "~/lib/currency"
import { toast } from "sonner"
import { cn } from "~/lib/utils"
import type { Transaction, TransactionType, IncomeCategory, ExpenseCategory } from "~/types"

const categoryLabels: Record<IncomeCategory | ExpenseCategory, string> = {
  land_sale: "Land Sale",
  interest: "Interest",
  penalty: "Late Penalty",
  other_income: "Other Income",
  salary: "Salary",
  commission: "Commission",
  utilities: "Utilities",
  maintenance: "Maintenance",
  marketing: "Marketing",
  other_expense: "Other Expense",
}

export default function FinancePage() {
  const { transactions, addTransaction, updateTransaction, deleteTransaction } = useData()

  // UI State
  const [search, setSearch] = useState("")
  const [typeFilter, setTypeFilter] = useState<string>("all")
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")

  // Modal State
  const [formOpen, setFormOpen] = useState(false)
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null)
  const [detailTransaction, setDetailTransaction] = useState<Transaction | null>(null)

  // Calculate stats
  const stats = useMemo(() => {
    const totalIncome = transactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + calculateTransactionTotal(t.items), 0)

    const totalExpense = transactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + calculateTransactionTotal(t.items), 0)

    const netProfit = totalIncome - totalExpense

    // This month's transactions
    const now = new Date()
    const thisMonth = transactions.filter((t) => {
      const date = new Date(t.date)
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()
    })

    const monthIncome = thisMonth
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + calculateTransactionTotal(t.items), 0)

    const monthExpense = thisMonth
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + calculateTransactionTotal(t.items), 0)

    return { totalIncome, totalExpense, netProfit, monthIncome, monthExpense }
  }, [transactions])

  // Get unique categories for filter
  const categories = useMemo(() => {
    const uniqueCategories = [...new Set(transactions.map((t) => t.category))]
    return uniqueCategories.sort()
  }, [transactions])

  // Filter transactions
  const filteredTransactions = useMemo(() => {
    return transactions
      .filter((transaction) => {
        const matchesSearch =
          search === "" ||
          (transaction.note?.toLowerCase() || "").includes(search.toLowerCase()) ||
          categoryLabels[transaction.category as keyof typeof categoryLabels]
            ?.toLowerCase()
            .includes(search.toLowerCase())

        const matchesType = typeFilter === "all" || transaction.type === typeFilter
        const matchesCategory = categoryFilter === "all" || transaction.category === categoryFilter
        const matchesDateFrom = !dateFrom || transaction.date >= dateFrom
        const matchesDateTo = !dateTo || transaction.date <= dateTo

        return matchesSearch && matchesType && matchesCategory && matchesDateFrom && matchesDateTo
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [transactions, search, typeFilter, categoryFilter, dateFrom, dateTo])

  // Handlers
  const handleAddTransaction = () => {
    setSelectedTransaction(null)
    setFormOpen(true)
  }

  const handleEditTransaction = (transaction: Transaction) => {
    setSelectedTransaction(transaction)
    setFormOpen(true)
  }

  const handleDeleteTransaction = (transaction: Transaction) => {
    deleteTransaction(transaction.id)
    toast.success("Transaction deleted")
  }

  const handleFormSubmit = (data: Omit<Transaction, "id" | "createdAt">) => {
    if (selectedTransaction) {
      updateTransaction(selectedTransaction.id, data)
      toast.success("Transaction updated")
    } else {
      addTransaction(data as Omit<Transaction, "id" | "createdAt">)
      toast.success("Transaction added")
    }
  }

  const statCards = [
    {
      title: "Total Income",
      value: formatCurrency(stats.totalIncome, "KIP"),
      icon: ArrowUpRight,
      color: "text-success",
    },
    {
      title: "Total Expenses",
      value: formatCurrency(stats.totalExpense, "KIP"),
      icon: ArrowDownLeft,
      color: "text-destructive",
    },
    {
      title: "Net Profit",
      value: formatCurrency(stats.netProfit, "KIP"),
      icon: stats.netProfit >= 0 ? TrendingUp : TrendingDown,
      color: stats.netProfit >= 0 ? "text-success" : "text-destructive",
    },
    {
      title: "This Month Income",
      value: formatCurrency(stats.monthIncome, "KIP"),
      icon: DollarSign,
      color: "text-primary",
    },
  ]

  return (
    <>
      <AppHeader
        breadcrumbs={[{ label: "Finance", href: "#" }, { label: "Transactions" }]}
      />

      <div className="flex flex-1 flex-col gap-6 p-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Finance</h1>
            <p className="text-sm text-muted-foreground">
              Track income and expenses for your land sale business.
            </p>
          </div>
          <Button onClick={handleAddTransaction}>
            <Plus className="size-4" />
            Add Transaction
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {statCards.map((stat) => (
            <Card key={stat.title} className="rounded-md p-4">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <stat.icon className={cn("size-4", stat.color)} />
              </CardHeader>
              <CardContent className="-mt-2">
                <div className="text-lg font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center justify-between mt-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search transactions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="size-4 text-muted-foreground" />
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="income">Income</SelectItem>
                <SelectItem value="expense">Expense</SelectItem>
              </SelectContent>
            </Select>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {categoryLabels[cat as keyof typeof categoryLabels] || cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-36"
              placeholder="From"
            />
            <span className="text-xs text-muted-foreground">to</span>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-36"
            />
          </div>
        </div>

        {/* Transactions Table */}
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Note</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTransactions.length > 0 ? (
                filteredTransactions.map((transaction) => (
                  <TableRow key={transaction.id}>
                    <TableCell>{formatDate(transaction.date)}</TableCell>
                    <TableCell>
                      <Badge
                        variant={transaction.type === "income" ? "default" : "destructive"}
                        className={
                          transaction.type === "income"
                            ? "bg-success/10 text-success border-success/20"
                            : ""
                        }
                      >
                        {transaction.type === "income" ? (
                          <ArrowUpRight className="mr-1 size-3" />
                        ) : (
                          <ArrowDownLeft className="mr-1 size-3" />
                        )}
                        {transaction.type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {categoryLabels[transaction.category as keyof typeof categoryLabels] ||
                        transaction.category}
                    </TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          "font-medium",
                          transaction.type === "income" ? "text-success" : "text-destructive"
                        )}
                      >
                        {transaction.type === "income" ? "+" : "-"}
                        {formatCurrency(calculateTransactionTotal(transaction.items), transaction.currency)}
                      </span>
                    </TableCell>
                    <TableCell className="max-w-48 truncate text-muted-foreground">
                      {transaction.note || "-"}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-8">
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setDetailTransaction(transaction)}>
                            <Eye className="size-4" />
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleEditTransaction(transaction)}>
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
                                <AlertDialogTitle>Delete Transaction</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete this transaction? This action
                                  cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDeleteTransaction(transaction)}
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
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center">
                    <p className="text-muted-foreground">
                      {search || typeFilter !== "all" || categoryFilter !== "all" || dateFrom || dateTo
                        ? "No transactions match your search criteria."
                        : "No transactions yet. Add your first transaction to get started."}
                    </p>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Form Modal */}
      <TransactionForm
        open={formOpen}
        onOpenChange={setFormOpen}
        transaction={selectedTransaction}
        onSubmit={handleFormSubmit}
      />

      {/* Detail Modal */}
      <Dialog open={!!detailTransaction} onOpenChange={(open) => !open && setDetailTransaction(null)}>
        <DialogContent className="sm:max-w-2xl">
          {detailTransaction && (() => {
            const total = calculateTransactionTotal(detailTransaction.items)
            const isIncome = detailTransaction.type === "income"
            return (
              <>
                <DialogHeader>
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "flex size-10 items-center justify-center rounded-full",
                      isIncome ? "bg-success/10" : "bg-destructive/10"
                    )}>
                      {isIncome
                        ? <ArrowUpRight className="size-5 text-success" />
                        : <ArrowDownLeft className="size-5 text-destructive" />
                      }
                    </div>
                    <div>
                      <DialogTitle className="text-lg">Transaction Details</DialogTitle>
                      <p className="text-xs text-muted-foreground mt-0.5">ID: {detailTransaction.id}</p>
                    </div>
                  </div>
                </DialogHeader>

                {/* Summary fields */}
                <div className="grid grid-cols-2 gap-4 mt-2">
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <Tag className="size-3" /> Type
                    </p>
                    <Badge
                      variant={isIncome ? "default" : "destructive"}
                      className={isIncome ? "bg-success/10 text-success border-success/20" : ""}
                    >
                      {isIncome ? <ArrowUpRight className="mr-1 size-3" /> : <ArrowDownLeft className="mr-1 size-3" />}
                      {detailTransaction.type}
                    </Badge>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <Tag className="size-3" /> Category
                    </p>
                    <p className="text-sm font-medium">
                      {categoryLabels[detailTransaction.category as keyof typeof categoryLabels] || detailTransaction.category}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <Calendar className="size-3" /> Date
                    </p>
                    <p className="text-sm font-medium">{formatDate(detailTransaction.date)}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Currency</p>
                    <p className="text-sm font-medium">{detailTransaction.currency}</p>
                  </div>
                </div>

                {detailTransaction.note && (
                  <>
                    <Separator />
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <FileText className="size-3" /> Note
                      </p>
                      <p className="text-sm">{detailTransaction.note}</p>
                    </div>
                  </>
                )}

                <Separator />

                {/* Items table */}
                <div className="space-y-2">
                  <p className="text-sm font-medium">Items ({detailTransaction.items.length})</p>
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead className="text-right w-16">Qty</TableHead>
                          <TableHead className="text-right">Price</TableHead>
                          <TableHead className="text-right">Subtotal</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {detailTransaction.items.map((item, idx) => (
                          <TableRow key={idx}>
                            <TableCell className="text-sm">{item.name}</TableCell>
                            <TableCell className="text-sm text-right">{item.quantity}</TableCell>
                            <TableCell className="text-sm text-right">
                              {formatCurrency(item.price, detailTransaction.currency)}
                            </TableCell>
                            <TableCell className="text-sm text-right font-medium">
                              {formatCurrency(item.quantity * item.price, detailTransaction.currency)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                {/* Total */}
                <div className="flex items-center justify-between rounded-lg bg-muted/50 px-4 py-3">
                  <span className="text-sm font-medium">Total</span>
                  <span className={cn(
                    "text-lg font-bold",
                    isIncome ? "text-success" : "text-destructive"
                  )}>
                    {isIncome ? "+" : "-"}{formatCurrency(total, detailTransaction.currency)}
                  </span>
                </div>
              </>
            )
          })()}
        </DialogContent>
      </Dialog>
    </>
  )
}
