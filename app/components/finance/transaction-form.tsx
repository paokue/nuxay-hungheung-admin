
import { useEffect } from "react"
import { useForm, useFieldArray } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Plus, Trash2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "~/components/ui/form"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import { Input } from "~/components/ui/input"
import { Textarea } from "~/components/ui/textarea"
import { Button } from "~/components/ui/button"
import { Spinner } from "~/components/ui/spinner"
import { Separator } from "~/components/ui/separator"
import { FieldGroup, Field, FieldLabel } from "~/components/ui/field"
import { formatCurrency } from "~/lib/currency"
import type { Transaction, IncomeCategory, ExpenseCategory, Currency } from "~/types"

const itemSchema = z.object({
  name: z.string().min(1, "Item name is required"),
  quantity: z.coerce.number().min(1, "Quantity must be at least 1"),
  price: z.coerce.number().min(1, "Price is required"),
})

const transactionSchema = z.object({
  type: z.enum(["income", "expense"] as const),
  category: z.string().min(1, "Category is required"),
  items: z.array(itemSchema).min(1, "At least one item is required"),
  currency: z.enum(["KIP", "THB", "USD"] as const),
  date: z.string().min(1, "Date is required"),
  note: z.string().optional(),
})

type TransactionFormData = z.infer<typeof transactionSchema>

interface TransactionFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  transaction?: Transaction | null
  onSubmit: (data: Omit<Transaction, "id" | "createdAt">) => void
}

const incomeCategories: { value: IncomeCategory; label: string }[] = [
  { value: "land_sale", label: "Land Sale" },
  { value: "interest", label: "Interest" },
  { value: "penalty", label: "Late Penalty" },
  { value: "other_income", label: "Other Income" },
]

const expenseCategories: { value: ExpenseCategory; label: string }[] = [
  { value: "salary", label: "Salary" },
  { value: "commission", label: "Commission" },
  { value: "utilities", label: "Utilities" },
  { value: "maintenance", label: "Maintenance" },
  { value: "marketing", label: "Marketing" },
  { value: "other_expense", label: "Other Expense" },
]

const currencyOptions: { value: Currency; label: string }[] = [
  { value: "KIP", label: "KIP" },
  { value: "THB", label: "THB" },
  { value: "USD", label: "USD" },
]

const defaultItem = { name: "", quantity: 1, price: 0 }

export function TransactionForm({
  open,
  onOpenChange,
  transaction,
  onSubmit,
}: TransactionFormProps) {
  const form = useForm<TransactionFormData>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type: "income",
      category: "",
      items: [{ ...defaultItem }],
      currency: "KIP",
      date: new Date().toISOString().split("T")[0],
      note: "",
    },
  })

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  })

  const isEditing = !!transaction
  const selectedType = form.watch("type")
  const watchedItems = form.watch("items")
  const selectedCurrency = form.watch("currency")

  const totalPrice = watchedItems.reduce(
    (sum, item) => sum + (item.quantity || 0) * (item.price || 0),
    0
  )

  useEffect(() => {
    if (transaction) {
      form.reset({
        type: transaction.type,
        category: transaction.category,
        items: transaction.items.length > 0
          ? transaction.items
          : [{ ...defaultItem }],
        currency: transaction.currency,
        date: transaction.date,
        note: transaction.note || "",
      })
    } else {
      form.reset({
        type: "income",
        category: "",
        items: [{ ...defaultItem }],
        currency: "KIP",
        date: new Date().toISOString().split("T")[0],
        note: "",
      })
    }
  }, [transaction, form])

  // Reset category when type changes
  useEffect(() => {
    if (!isEditing) {
      form.setValue("category", "")
    }
  }, [selectedType, isEditing, form])

  const handleSubmit = (data: TransactionFormData) => {
    onSubmit(data as Omit<Transaction, "id" | "createdAt">)
    onOpenChange(false)
    form.reset()
  }

  const categories = selectedType === "income" ? incomeCategories : expenseCategories

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Transaction" : "Add Transaction"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the transaction details."
              : "Record a new income or expense transaction."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FieldGroup>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel>Type</FieldLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="income">Income</SelectItem>
                          <SelectItem value="expense">Expense</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </Field>
                  )}
                />

                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel>Category</FieldLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {categories.map((cat) => (
                            <SelectItem key={cat.value} value={cat.value}>
                              {cat.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </Field>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel>Date</FieldLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </Field>
                  )}
                />
                <FormField
                  control={form.control}
                  name="currency"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel>Currency</FieldLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Currency" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {currencyOptions.map((cur) => (
                            <SelectItem key={cur.value} value={cur.value}>
                              {cur.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </Field>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="note"
                render={({ field }) => (
                  <Field>
                    <FieldLabel>Note (Optional)</FieldLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Add a note..."
                        className="min-h-16"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </Field>
                )}
              />
            </FieldGroup>

            <Separator />

            {/* Items Section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <FieldLabel>Items</FieldLabel>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => append({ ...defaultItem })}
                >
                  <Plus className="size-3.5" />
                  Add Item
                </Button>
              </div>

              {form.formState.errors.items?.root && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.items.root.message}
                </p>
              )}

              <div className="space-y-3">
                {fields.map((field, index) => {
                  const itemTotal = (watchedItems[index]?.quantity || 0) * (watchedItems[index]?.price || 0)
                  return (
                    <div key={field.id} className="rounded-lg border p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-muted-foreground">
                          Item {index + 1}
                        </span>
                        {fields.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 text-destructive hover:text-destructive"
                            onClick={() => remove(index)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
                      </div>
                      <FormField
                        control={form.control}
                        name={`items.${index}.name`}
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input placeholder="Item name" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="grid grid-cols-5 gap-2 items-end">
                        <div className="col-span-1">
                          <FormField
                            control={form.control}
                            name={`items.${index}.quantity`}
                            render={({ field }) => (
                              <FormItem>
                                <label className="text-xs text-muted-foreground">Qty</label>
                                <FormControl>
                                  <Input type="number" min={1} placeholder="1" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <div className="col-span-2">
                          <FormField
                            control={form.control}
                            name={`items.${index}.price`}
                            render={({ field }) => (
                              <FormItem>
                                <label className="text-xs text-muted-foreground">Price</label>
                                <FormControl>
                                  <Input type="number" min={0} placeholder="0" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <div className="col-span-2 text-right pb-2">
                          <span className="text-xs text-muted-foreground">Subtotal</span>
                          <p className="text-sm font-medium">
                            {formatCurrency(itemTotal, selectedCurrency)}
                          </p>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Total */}
              <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2">
                <span className="text-sm font-medium">Total</span>
                <span className="text-base font-bold">
                  {formatCurrency(totalPrice, selectedCurrency)}
                </span>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Spinner className="mr-2" />}
                {isEditing ? "Save Changes" : "Add Transaction"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
