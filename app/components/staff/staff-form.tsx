
import { useEffect } from "react"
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
import { useData } from "~/lib/data-store"
import type { Staff, SalaryType, StaffStatus } from "~/types"

const staffSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  roleId: z.string().min(1, "Role is required"),
  phone: z.string().min(1, "Phone is required"),
  email: z.string().email("Invalid email address"),
  salaryType: z.enum(["fixed", "commission", "hybrid"] as const),
  baseSalary: z.coerce.number().min(0, "Base salary must be positive"),
  commissionRate: z.coerce.number().min(0).max(100, "Commission rate must be between 0-100"),
  joinDate: z.string().min(1, "Join date is required"),
  status: z.enum(["active", "inactive"] as const),
})

type StaffFormData = z.infer<typeof staffSchema>

interface StaffFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  staff?: Staff | null
  onSubmit: (data: StaffFormData) => void
}

const salaryTypeOptions: { value: SalaryType; label: string; description: string }[] = [
  { value: "fixed", label: "Fixed", description: "Monthly fixed salary" },
  { value: "commission", label: "Commission", description: "Commission only" },
  { value: "hybrid", label: "Hybrid", description: "Base salary + commission" },
]

const statusOptions: { value: StaffStatus; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
]

export function StaffForm({ open, onOpenChange, staff, onSubmit }: StaffFormProps) {
  const { roles } = useData()
  
  const form = useForm<StaffFormData>({
    resolver: zodResolver(staffSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      roleId: "",
      phone: "",
      email: "",
      salaryType: "hybrid",
      baseSalary: 0,
      commissionRate: 0,
      joinDate: new Date().toISOString().split("T")[0],
      status: "active",
    },
  })

  const isEditing = !!staff
  const salaryType = form.watch("salaryType")

  useEffect(() => {
    if (staff) {
      form.reset({
        firstName: staff.firstName,
        lastName: staff.lastName,
        roleId: staff.roleId,
        phone: staff.phone,
        email: staff.email,
        salaryType: staff.salaryType,
        baseSalary: staff.baseSalary,
        commissionRate: staff.commissionRate,
        joinDate: staff.joinDate,
        status: staff.status,
      })
    } else {
      form.reset({
        firstName: "",
        lastName: "",
        roleId: roles[0]?.id || "",
        phone: "",
        email: "",
        salaryType: "hybrid",
        baseSalary: 0,
        commissionRate: 0,
        joinDate: new Date().toISOString().split("T")[0],
        status: "active",
      })
    }
  }, [staff, form, roles])

  const handleSubmit = (data: StaffFormData) => {
    // Adjust salary fields based on type
    if (data.salaryType === "fixed") {
      data.commissionRate = 0
    } else if (data.salaryType === "commission") {
      data.baseSalary = 0
    }
    onSubmit(data)
    onOpenChange(false)
    form.reset()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Staff" : "Add New Staff"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update staff member information below."
              : "Enter the staff details to add them to the system."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            {/* Personal Information */}
            <div>
              <h3 className="text-sm font-medium mb-3">Personal Information</h3>
              <FieldGroup>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="firstName"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>First Name</FieldLabel>
                        <FormControl>
                          <Input placeholder="Enter first name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </Field>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="lastName"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Last Name</FieldLabel>
                        <FormControl>
                          <Input placeholder="Enter last name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </Field>
                    )}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Phone</FieldLabel>
                        <FormControl>
                          <Input placeholder="020-XXXXXXX" {...field} />
                        </FormControl>
                        <FormMessage />
                      </Field>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Email</FieldLabel>
                        <FormControl>
                          <Input type="email" placeholder="email@example.com" {...field} />
                        </FormControl>
                        <FormMessage />
                      </Field>
                    )}
                  />
                </div>
              </FieldGroup>
            </div>

            <Separator />

            {/* Role & Status */}
            <div>
              <h3 className="text-sm font-medium mb-3">Role & Status</h3>
              <FieldGroup>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="roleId"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Role</FieldLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select role" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {roles.map((role) => (
                              <SelectItem key={role.id} value={role.id}>
                                {role.name}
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
                    name="status"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Status</FieldLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {statusOptions.map((option) => (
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
                </div>
                <FormField
                  control={form.control}
                  name="joinDate"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel>Join Date</FieldLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </Field>
                  )}
                />
              </FieldGroup>
            </div>

            <Separator />

            {/* Salary Information */}
            <div>
              <h3 className="text-sm font-medium mb-3">Salary Information</h3>
              <FieldGroup>
                <FormField
                  control={form.control}
                  name="salaryType"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel>Salary Type</FieldLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select salary type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {salaryTypeOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              <div>
                                <span>{option.label}</span>
                                <span className="text-xs text-muted-foreground ml-2">
                                  ({option.description})
                                </span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </Field>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  {(salaryType === "fixed" || salaryType === "hybrid") && (
                    <FormField
                      control={form.control}
                      name="baseSalary"
                      render={({ field }) => (
                        <Field>
                          <FieldLabel>Base Salary (KIP)</FieldLabel>
                          <FormControl>
                            <Input type="number" placeholder="0" {...field} />
                          </FormControl>
                          <FormMessage />
                        </Field>
                      )}
                    />
                  )}
                  {(salaryType === "commission" || salaryType === "hybrid") && (
                    <FormField
                      control={form.control}
                      name="commissionRate"
                      render={({ field }) => (
                        <Field>
                          <FieldLabel>Commission Rate (%)</FieldLabel>
                          <FormControl>
                            <Input type="number" step="0.1" placeholder="0" {...field} />
                          </FormControl>
                          <FormMessage />
                        </Field>
                      )}
                    />
                  )}
                </div>
              </FieldGroup>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Spinner className="mr-2" />}
                {isEditing ? "Save Changes" : "Add Staff"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
