
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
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
import { FieldGroup, Field, FieldLabel } from "~/components/ui/field"
import { formatCurrency } from "~/lib/currency"
import type { Currency, PaymentMethod } from "~/types"

const paymentSchema = z.object({
  amount: z.coerce.number().min(1, "Amount is required"),
  paymentDate: z.string().min(1, "Payment date is required"),
  dueDate: z.string().min(1, "Due date is required"),
  method: z.enum(["cash", "bank_transfer", "mobile_banking"] as const),
  receiptNumber: z.string().min(1, "Receipt number is required"),
  note: z.string().optional(),
})

type PaymentFormData = z.infer<typeof paymentSchema>

interface PaymentFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currency: Currency
  remainingBalance: number
  suggestedAmount: number
  onSubmit: (data: PaymentFormData & { currency: Currency }) => void
}

const methodOptions: { value: PaymentMethod; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "mobile_banking", label: "Mobile Banking" },
]

export function PaymentForm({
  open,
  onOpenChange,
  currency,
  remainingBalance,
  suggestedAmount,
  onSubmit,
}: PaymentFormProps) {
  const form = useForm<PaymentFormData>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      amount: suggestedAmount,
      paymentDate: new Date().toISOString().split("T")[0],
      dueDate: new Date().toISOString().split("T")[0],
      method: "bank_transfer",
      receiptNumber: `RCP-${Date.now()}`,
      note: "",
    },
  })

  const handleSubmit = (data: PaymentFormData) => {
    onSubmit({ ...data, currency })
    onOpenChange(false)
    form.reset()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Record Payment</DialogTitle>
          <DialogDescription>
            Remaining balance: {formatCurrency(remainingBalance, currency)}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FieldGroup>
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <Field>
                    <FieldLabel>Amount ({currency})</FieldLabel>
                    <FormControl>
                      <Input type="number" placeholder="0" {...field} />
                    </FormControl>
                    <FormMessage />
                  </Field>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="paymentDate"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel>Payment Date</FieldLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </Field>
                  )}
                />
                <FormField
                  control={form.control}
                  name="dueDate"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel>Due Date</FieldLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </Field>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="method"
                render={({ field }) => (
                  <Field>
                    <FieldLabel>Payment Method</FieldLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select method" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {methodOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </Field>
                )}
              />

              <FormField
                control={form.control}
                name="receiptNumber"
                render={({ field }) => (
                  <Field>
                    <FieldLabel>Receipt Number</FieldLabel>
                    <FormControl>
                      <Input placeholder="RCP-XXXXXX" {...field} />
                    </FormControl>
                    <FormMessage />
                  </Field>
                )}
              />

              <FormField
                control={form.control}
                name="note"
                render={({ field }) => (
                  <Field>
                    <FieldLabel>Note (Optional)</FieldLabel>
                    <FormControl>
                      <Textarea placeholder="Add any notes..." className="min-h-16" {...field} />
                    </FormControl>
                    <FormMessage />
                  </Field>
                )}
              />
            </FieldGroup>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Spinner className="mr-2" />}
                Record Payment
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
