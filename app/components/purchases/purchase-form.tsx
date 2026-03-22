
import { useEffect, useMemo } from "react"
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
import { Button } from "~/components/ui/button"
import { Spinner } from "~/components/ui/spinner"
import { FieldGroup, Field, FieldLabel } from "~/components/ui/field"
import { Separator } from "~/components/ui/separator"
import { Card, CardContent } from "~/components/ui/card"
import { Alert, AlertDescription } from "~/components/ui/alert"
import { Info } from "lucide-react"
import { formatCurrency, calculateMonthlyPayment } from "~/lib/currency"
import type { Customer, Staff, Project, Currency } from "~/types"

const purchaseSchema = z.object({
  customerId: z.string().min(1, "Customer is required"),
  staffId: z.string().min(1, "Sales staff is required"),
  projectId: z.string().min(1, "Project is required"),
  zoneId: z.string().min(1, "Zone is required"),
  totalArea: z.coerce.number().min(1, "Total area is required"),
  pricePerSqm: z.coerce.number().min(1, "Price per sqm is required"),
  currency: z.enum(["KIP", "THB", "USD"] as const),
  downPayment: z.coerce.number().min(0, "Down payment must be positive"),
  installmentMonths: z.coerce.number().min(0, "Installment months must be positive"),
  interestRate: z.coerce.number().min(0).max(100, "Interest rate must be between 0-100"),
  latePenaltyRate: z.coerce.number().min(0).max(100, "Late penalty must be between 0-100"),
  createdBy: z.string().min(1, "Created by is required"),
})

type PurchaseFormData = z.infer<typeof purchaseSchema>

interface PurchaseFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  customers: Customer[]
  staff: Staff[]
  projects: Project[]
  onSubmit: (data: PurchaseFormData & { totalPrice: number; monthlyPayment: number }) => void
}

const currencyOptions: { value: Currency; label: string }[] = [
  { value: "KIP", label: "KIP (Lao Kip)" },
  { value: "THB", label: "THB (Thai Baht)" },
  { value: "USD", label: "USD (US Dollar)" },
]

export function PurchaseForm({
  open,
  onOpenChange,
  customers,
  staff,
  projects,
  onSubmit,
}: PurchaseFormProps) {
  const admins = staff.filter((s) => s.roleId === "role-admin" && s.status === "active")
  const salesStaff = staff.filter((s) => s.roleId === "role-sales" && s.status === "active")
  const approvedProjects = projects.filter((p) => p.approvalStatus === "approved" && p.status === "open")

  const form = useForm<PurchaseFormData>({
    resolver: zodResolver(purchaseSchema),
    defaultValues: {
      customerId: "",
      staffId: "",
      projectId: "",
      zoneId: "",
      totalArea: 0,
      pricePerSqm: 0,
      currency: "KIP",
      downPayment: 0,
      installmentMonths: 12,
      interestRate: 0,
      latePenaltyRate: 2,
      createdBy: admins[0]?.id || "",
    },
  })

  const selectedProjectId = form.watch("projectId")
  const totalArea = form.watch("totalArea")
  const pricePerSqm = form.watch("pricePerSqm")
  const downPayment = form.watch("downPayment")
  const installmentMonths = form.watch("installmentMonths")
  const interestRate = form.watch("interestRate")
  const currency = form.watch("currency")

  // Get available zones for selected project
  const selectedProject = useMemo(() => {
    return approvedProjects.find((p) => p.id === selectedProjectId)
  }, [approvedProjects, selectedProjectId])

  const availableZones = useMemo(() => {
    return selectedProject?.zones.filter((z) => z.status !== "sold_out") || []
  }, [selectedProject])

  // Calculate totals
  const calculations = useMemo(() => {
    const totalPrice = totalArea * pricePerSqm
    const principal = totalPrice - downPayment
    const monthlyPayment = calculateMonthlyPayment(principal, installmentMonths, interestRate)

    return {
      totalPrice,
      principal,
      monthlyPayment,
    }
  }, [totalArea, pricePerSqm, downPayment, installmentMonths, interestRate])

  // Auto-fill price when zone is selected
  const handleZoneChange = (zoneId: string) => {
    form.setValue("zoneId", zoneId)
    const zone = selectedProject?.zones.find((z) => z.id === zoneId)
    if (zone) {
      form.setValue("pricePerSqm", zone.pricePerSqm)
    }
  }

  // Reset zone when project changes
  useEffect(() => {
    form.setValue("zoneId", "")
    form.setValue("pricePerSqm", 0)
  }, [selectedProjectId, form])

  const handleSubmit = (data: PurchaseFormData) => {
    onSubmit({
      ...data,
      totalPrice: calculations.totalPrice,
      monthlyPayment: calculations.monthlyPayment,
    })
    onOpenChange(false)
    form.reset()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New Purchase</DialogTitle>
          <DialogDescription>
            Create a new land purchase record. It will be sent for manager approval.
          </DialogDescription>
        </DialogHeader>

        <Alert>
          <Info className="size-4" />
          <AlertDescription>
            New purchases require manager approval before payments can be recorded.
          </AlertDescription>
        </Alert>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            {/* Customer & Staff */}
            <div>
              <h3 className="text-sm font-medium mb-3">Customer & Sales</h3>
              <FieldGroup>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="customerId"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Customer</FieldLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select customer" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {customers.map((customer) => (
                              <SelectItem key={customer.id} value={customer.id}>
                                {customer.firstName} {customer.lastName}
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
                    name="staffId"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Sales Staff</FieldLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select staff" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {salesStaff.map((member) => (
                              <SelectItem key={member.id} value={member.id}>
                                {member.firstName} {member.lastName}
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
                  name="createdBy"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel>Created By (Admin)</FieldLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select admin" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {admins.map((admin) => (
                            <SelectItem key={admin.id} value={admin.id}>
                              {admin.firstName} {admin.lastName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </Field>
                  )}
                />
              </FieldGroup>
            </div>

            <Separator />

            {/* Project & Zone */}
            <div>
              <h3 className="text-sm font-medium mb-3">Land Selection</h3>
              <FieldGroup>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="projectId"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Project</FieldLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select project" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {approvedProjects.map((project) => (
                              <SelectItem key={project.id} value={project.id}>
                                {project.name}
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
                    name="zoneId"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Zone</FieldLabel>
                        <Select
                          onValueChange={handleZoneChange}
                          value={field.value}
                          disabled={!selectedProjectId}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue
                                placeholder={
                                  selectedProjectId ? "Select zone" : "Select project first"
                                }
                              />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {availableZones.map((zone) => (
                              <SelectItem key={zone.id} value={zone.id}>
                                {zone.name} - {formatCurrency(zone.pricePerSqm, "KIP")}/m²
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
                    name="totalArea"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Total Area (m²)</FieldLabel>
                        <FormControl>
                          <Input type="number" placeholder="0" {...field} />
                        </FormControl>
                        <FormMessage />
                      </Field>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="pricePerSqm"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Price per m²</FieldLabel>
                        <FormControl>
                          <Input type="number" placeholder="0" {...field} />
                        </FormControl>
                        <FormMessage />
                      </Field>
                    )}
                  />
                </div>
              </FieldGroup>
            </div>

            <Separator />

            {/* Payment Terms */}
            <div>
              <h3 className="text-sm font-medium mb-3">Payment Terms</h3>
              <FieldGroup>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="currency"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Currency</FieldLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select currency" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {currencyOptions.map((option) => (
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
                    name="downPayment"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Down Payment</FieldLabel>
                        <FormControl>
                          <Input type="number" placeholder="0" {...field} />
                        </FormControl>
                        <FormMessage />
                      </Field>
                    )}
                  />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="installmentMonths"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Installment (months)</FieldLabel>
                        <FormControl>
                          <Input type="number" placeholder="12" {...field} />
                        </FormControl>
                        <FormMessage />
                      </Field>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="interestRate"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Interest Rate (%)</FieldLabel>
                        <FormControl>
                          <Input type="number" step="0.1" placeholder="0" {...field} />
                        </FormControl>
                        <FormMessage />
                      </Field>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="latePenaltyRate"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Late Penalty (%)</FieldLabel>
                        <FormControl>
                          <Input type="number" step="0.1" placeholder="2" {...field} />
                        </FormControl>
                        <FormMessage />
                      </Field>
                    )}
                  />
                </div>
              </FieldGroup>
            </div>

            {/* Calculation Summary */}
            {calculations.totalPrice > 0 && (
              <Card className="bg-muted/50">
                <CardContent className="py-4">
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <p className="text-xs text-muted-foreground">Total Price</p>
                      <p className="font-semibold">
                        {formatCurrency(calculations.totalPrice, currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Principal</p>
                      <p className="font-semibold">
                        {formatCurrency(calculations.principal, currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Monthly Payment</p>
                      <p className="font-semibold text-primary">
                        {formatCurrency(calculations.monthlyPayment, currency)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Spinner className="mr-2" />}
                Submit for Approval
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
