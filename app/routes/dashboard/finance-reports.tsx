
import { useState, useMemo } from "react"
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
} from "lucide-react"
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card"
import { Input } from "~/components/ui/input"
import { Badge } from "~/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "~/components/ui/chart"
import { AppHeader } from "~/components/app-header"
import { useData } from "~/lib/data-store"
import { formatCurrency, formatCompactNumber, calculateTransactionTotal } from "~/lib/currency"
import { cn } from "~/lib/utils"
import type { IncomeCategory, ExpenseCategory } from "~/types"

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

const COLORS = [
  "hsl(142, 71%, 45%)",
  "hsl(217, 91%, 60%)",
  "hsl(47, 96%, 53%)",
  "hsl(280, 67%, 55%)",
  "hsl(15, 85%, 57%)",
  "hsl(180, 60%, 45%)",
  "hsl(340, 75%, 55%)",
  "hsl(100, 55%, 45%)",
]

const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

export default function FinanceReportsPage() {
  const { transactions } = useData()

  const currentYear = new Date().getFullYear()
  const [selectedYear, setSelectedYear] = useState("2024")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")

  // Available years from transactions
  const availableYears = useMemo(() => {
    const years = new Set(transactions.map((t) => new Date(t.date).getFullYear()))
    years.add(currentYear)
    return Array.from(years).sort((a, b) => b - a)
  }, [transactions, currentYear])

  // Filter transactions by selected year and optional date range
  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      const year = new Date(t.date).getFullYear()
      const matchesYear = year === Number(selectedYear)
      const matchesFrom = !dateFrom || t.date >= dateFrom
      const matchesTo = !dateTo || t.date <= dateTo
      return matchesYear && matchesFrom && matchesTo
    })
  }, [transactions, selectedYear, dateFrom, dateTo])

  // ---- Summary stats ----
  const summary = useMemo(() => {
    const income = filteredTransactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + calculateTransactionTotal(t.items), 0)
    const expense = filteredTransactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + calculateTransactionTotal(t.items), 0)
    return {
      income,
      expense,
      net: income - expense,
      count: filteredTransactions.length,
    }
  }, [filteredTransactions])

  // ---- Monthly trend (bar chart) ----
  const monthlyData = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, i) => ({
      month: monthNames[i],
      income: 0,
      expense: 0,
    }))
    filteredTransactions.forEach((t) => {
      const m = new Date(t.date).getMonth()
      const total = calculateTransactionTotal(t.items)
      if (t.type === "income") months[m].income += total
      else months[m].expense += total
    })
    return months
  }, [filteredTransactions])

  const monthlyChartConfig: ChartConfig = {
    income: { label: "Income", color: "hsl(142, 71%, 45%)" },
    expense: { label: "Expense", color: "hsl(0, 84%, 60%)" },
  }

  // ---- Income vs Expense over time (line chart) ----
  const cumulativeData = useMemo(() => {
    let incomeAcc = 0
    let expenseAcc = 0
    return monthlyData.map((m) => {
      incomeAcc += m.income
      expenseAcc += m.expense
      return {
        month: m.month,
        income: incomeAcc,
        expense: expenseAcc,
        net: incomeAcc - expenseAcc,
      }
    })
  }, [monthlyData])

  const cumulativeChartConfig: ChartConfig = {
    income: { label: "Cumulative Income", color: "hsl(142, 71%, 45%)" },
    expense: { label: "Cumulative Expense", color: "hsl(0, 84%, 60%)" },
    net: { label: "Net Profit", color: "hsl(217, 91%, 60%)" },
  }

  // ---- Category breakdown (pie chart + table) ----
  const incomeByCategory = useMemo(() => {
    const map: Record<string, number> = {}
    filteredTransactions
      .filter((t) => t.type === "income")
      .forEach((t) => {
        const total = calculateTransactionTotal(t.items)
        map[t.category] = (map[t.category] || 0) + total
      })
    return Object.entries(map)
      .map(([category, amount]) => ({
        category,
        label: categoryLabels[category as keyof typeof categoryLabels] || category,
        amount,
      }))
      .sort((a, b) => b.amount - a.amount)
  }, [filteredTransactions])

  const expenseByCategory = useMemo(() => {
    const map: Record<string, number> = {}
    filteredTransactions
      .filter((t) => t.type === "expense")
      .forEach((t) => {
        const total = calculateTransactionTotal(t.items)
        map[t.category] = (map[t.category] || 0) + total
      })
    return Object.entries(map)
      .map(([category, amount]) => ({
        category,
        label: categoryLabels[category as keyof typeof categoryLabels] || category,
        amount,
      }))
      .sort((a, b) => b.amount - a.amount)
  }, [filteredTransactions])

  const incomePieConfig: ChartConfig = Object.fromEntries(
    incomeByCategory.map((c, i) => [c.category, { label: c.label, color: COLORS[i % COLORS.length] }])
  )
  const expensePieConfig: ChartConfig = Object.fromEntries(
    expenseByCategory.map((c, i) => [c.category, { label: c.label, color: COLORS[i % COLORS.length] }])
  )

  // ---- Top items by amount ----
  const topItems = useMemo(() => {
    return filteredTransactions
      .flatMap((t) =>
        t.items.map((item) => ({
          name: item.name,
          type: t.type,
          category: t.category,
          date: t.date,
          total: item.quantity * item.price,
          currency: t.currency,
        }))
      )
      .sort((a, b) => b.total - a.total)
      .slice(0, 10)
  }, [filteredTransactions])

  // ---- Monthly comparison table ----
  const monthlyComparison = useMemo(() => {
    return monthlyData
      .map((m, i) => ({
        ...m,
        net: m.income - m.expense,
        monthIndex: i,
      }))
      .filter((m) => m.income > 0 || m.expense > 0)
  }, [monthlyData])

  return (
    <>
      <AppHeader
        breadcrumbs={[{ label: "Finance", href: "/finance" }, { label: "Reports" }]}
      />

      <div className="flex flex-1 flex-col gap-6 p-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Financial Reports</h1>
            <p className="text-sm text-muted-foreground">
              Analyze income, expenses, and profitability.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Calendar className="size-4 text-muted-foreground" />
            <Select value={selectedYear} onValueChange={setSelectedYear}>
              <SelectTrigger className="w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {availableYears.map((y) => (
                  <SelectItem key={y} value={String(y)}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-36"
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

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="rounded-md p-2 shadow-none">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Income</CardTitle>
              <ArrowUpRight className="size-4 text-success" />
            </CardHeader>
            <CardContent>
              <div className="text-lg font-bold text-success">{formatCurrency(summary.income, "KIP")}</div>
              <p className="text-xs text-muted-foreground mt-1">{selectedYear}</p>
            </CardContent>
          </Card>
          <Card className="rounded-md p-2 shadow-none">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Expenses</CardTitle>
              <ArrowDownLeft className="size-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-lg font-bold text-destructive">{formatCurrency(summary.expense, "KIP")}</div>
              <p className="text-xs text-muted-foreground mt-1">{selectedYear}</p>
            </CardContent>
          </Card>
          <Card className="rounded-md p-2 shadow-none">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Net Profit</CardTitle>
              {summary.net >= 0 ? (
                <TrendingUp className="size-4 text-success" />
              ) : (
                <TrendingDown className="size-4 text-destructive" />
              )}
            </CardHeader>
            <CardContent>
              <div className={cn("text-lg font-bold", summary.net >= 0 ? "text-success" : "text-destructive")}>
                {formatCurrency(summary.net, "KIP")}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {summary.expense > 0
                  ? `${((summary.net / summary.expense) * 100).toFixed(1)}% margin`
                  : "N/A"}
              </p>
            </CardContent>
          </Card>
          <Card className="rounded-md p-2 shadow-none">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Transactions</CardTitle>
              <DollarSign className="size-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-lg font-bold">{summary.count}</div>
              <p className="text-xs text-muted-foreground mt-1">Total records</p>
            </CardContent>
          </Card>
        </div>

        {/* Monthly Income vs Expense Bar Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Monthly Income vs Expenses</CardTitle>
            <CardDescription>Side-by-side comparison for {selectedYear}</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={monthlyChartConfig} className="h-[300px] w-full">
              <BarChart data={monthlyData} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => formatCompactNumber(v)}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={(value, name) => (
                        <span>
                          {name === "income" ? "Income" : "Expense"}:{" "}
                          <strong>{formatCurrency(Number(value), "KIP")}</strong>
                        </span>
                      )}
                    />
                  }
                />
                <Bar dataKey="income" fill="var(--color-income)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expense" fill="var(--color-expense)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Cumulative Line Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Cumulative Trend</CardTitle>
            <CardDescription>Running totals of income, expense, and net profit</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={cumulativeChartConfig} className="h-[300px] w-full">
              <LineChart data={cumulativeData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => formatCompactNumber(v)}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={(value, name) => (
                        <span>
                          {name === "income" ? "Income" : name === "expense" ? "Expense" : "Net"}:{" "}
                          <strong>{formatCurrency(Number(value), "KIP")}</strong>
                        </span>
                      )}
                    />
                  }
                />
                <Line type="monotone" dataKey="income" stroke="var(--color-income)" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="expense" stroke="var(--color-expense)" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="net" stroke="var(--color-net)" strokeWidth={2} strokeDasharray="5 5" dot={false} />
              </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Category Breakdown - Pie Charts */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Income by Category */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ArrowUpRight className="size-4 text-success" />
                Income by Category
              </CardTitle>
              <CardDescription>Breakdown of income sources</CardDescription>
            </CardHeader>
            <CardContent>
              {incomeByCategory.length > 0 ? (
                <div className="flex flex-col items-center gap-4">
                  <ChartContainer config={incomePieConfig} className="h-[220px] w-full">
                    <PieChart>
                      <ChartTooltip
                        content={
                          <ChartTooltipContent
                            formatter={(value) => (
                              <strong>{formatCurrency(Number(value), "KIP")}</strong>
                            )}
                          />
                        }
                      />
                      <Pie
                        data={incomeByCategory}
                        dataKey="amount"
                        nameKey="label"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={90}
                        paddingAngle={2}
                      >
                        {incomeByCategory.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ChartContainer>
                  <div className="w-full space-y-2">
                    {incomeByCategory.map((c, i) => (
                      <div key={c.category} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <div
                            className="size-3 rounded-sm"
                            style={{ backgroundColor: COLORS[i % COLORS.length] }}
                          />
                          <span>{c.label}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-muted-foreground">
                            {summary.income > 0 ? `${((c.amount / summary.income) * 100).toFixed(1)}%` : "0%"}
                          </span>
                          <span className="font-medium">{formatCurrency(c.amount, "KIP")}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">No income data</p>
              )}
            </CardContent>
          </Card>

          {/* Expense by Category */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ArrowDownLeft className="size-4 text-destructive" />
                Expenses by Category
              </CardTitle>
              <CardDescription>Breakdown of expense types</CardDescription>
            </CardHeader>
            <CardContent>
              {expenseByCategory.length > 0 ? (
                <div className="flex flex-col items-center gap-4">
                  <ChartContainer config={expensePieConfig} className="h-[220px] w-full">
                    <PieChart>
                      <ChartTooltip
                        content={
                          <ChartTooltipContent
                            formatter={(value) => (
                              <strong>{formatCurrency(Number(value), "KIP")}</strong>
                            )}
                          />
                        }
                      />
                      <Pie
                        data={expenseByCategory}
                        dataKey="amount"
                        nameKey="label"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={90}
                        paddingAngle={2}
                      >
                        {expenseByCategory.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ChartContainer>
                  <div className="w-full space-y-2">
                    {expenseByCategory.map((c, i) => (
                      <div key={c.category} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <div
                            className="size-3 rounded-sm"
                            style={{ backgroundColor: COLORS[i % COLORS.length] }}
                          />
                          <span>{c.label}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-muted-foreground">
                            {summary.expense > 0 ? `${((c.amount / summary.expense) * 100).toFixed(1)}%` : "0%"}
                          </span>
                          <span className="font-medium">{formatCurrency(c.amount, "KIP")}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">No expense data</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Monthly Comparison Table */}
        <Card>
          <CardHeader>
            <CardTitle>Monthly Summary</CardTitle>
            <CardDescription>Month-by-month breakdown for {selectedYear}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Month</TableHead>
                    <TableHead className="text-right">Income</TableHead>
                    <TableHead className="text-right">Expenses</TableHead>
                    <TableHead className="text-right">Net</TableHead>
                    <TableHead className="text-right">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {monthlyComparison.length > 0 ? (
                    <>
                      {monthlyComparison.map((m) => (
                        <TableRow key={m.month}>
                          <TableCell className="font-medium">{m.month} {selectedYear}</TableCell>
                          <TableCell className="text-right text-success">
                            {formatCurrency(m.income, "KIP")}
                          </TableCell>
                          <TableCell className="text-right text-destructive">
                            {formatCurrency(m.expense, "KIP")}
                          </TableCell>
                          <TableCell className={cn("text-right font-medium", m.net >= 0 ? "text-success" : "text-destructive")}>
                            {formatCurrency(m.net, "KIP")}
                          </TableCell>
                          <TableCell className="text-right">
                            <Badge variant={m.net >= 0 ? "default" : "destructive"} className={m.net >= 0 ? "bg-success/10 text-success border-success/20" : ""}>
                              {m.net >= 0 ? "Profit" : "Loss"}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                      {/* Totals row */}
                      <TableRow className="bg-muted/50 font-bold">
                        <TableCell>Total</TableCell>
                        <TableCell className="text-right text-success">
                          {formatCurrency(summary.income, "KIP")}
                        </TableCell>
                        <TableCell className="text-right text-destructive">
                          {formatCurrency(summary.expense, "KIP")}
                        </TableCell>
                        <TableCell className={cn("text-right", summary.net >= 0 ? "text-success" : "text-destructive")}>
                          {formatCurrency(summary.net, "KIP")}
                        </TableCell>
                        <TableCell />
                      </TableRow>
                    </>
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                        No transactions in {selectedYear}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
