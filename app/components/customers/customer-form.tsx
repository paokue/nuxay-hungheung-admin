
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
  FormLabel,
  FormMessage,
} from "~/components/ui/form"
import { Input } from "~/components/ui/input"
import { Button } from "~/components/ui/button"
import { Spinner } from "~/components/ui/spinner"
import { FieldGroup, Field, FieldLabel } from "~/components/ui/field"
import { Separator } from "~/components/ui/separator"
import type { Customer } from "~/types"

const customerSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  age: z.coerce.number().min(18, "Must be at least 18 years old").max(120, "Invalid age"),
  career: z.string().min(1, "Career is required"),
  phone: z.string().min(1, "Phone is required"),
  village: z.string().min(1, "Village is required"),
  district: z.string().min(1, "District is required"),
  province: z.string().min(1, "Province is required"),
  guarantorName: z.string().optional(),
  guarantorRelationship: z.string().optional(),
  guarantorPhone: z.string().optional(),
  referrerName: z.string().optional(),
  referrerPhone: z.string().optional(),
})

type CustomerFormData = z.infer<typeof customerSchema>

interface CustomerFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  customer?: Customer | null
  onSubmit: (data: CustomerFormData) => void
}

export function CustomerForm({ open, onOpenChange, customer, onSubmit }: CustomerFormProps) {
  const form = useForm<CustomerFormData>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      age: 25,
      career: "",
      phone: "",
      village: "",
      district: "",
      province: "",
      guarantorName: "",
      guarantorRelationship: "",
      guarantorPhone: "",
      referrerName: "",
      referrerPhone: "",
    },
  })

  const isEditing = !!customer

  useEffect(() => {
    if (customer) {
      form.reset({
        firstName: customer.firstName,
        lastName: customer.lastName,
        age: customer.age,
        career: customer.career,
        phone: customer.phone,
        village: customer.village,
        district: customer.district,
        province: customer.province,
        guarantorName: customer.guarantorName || "",
        guarantorRelationship: customer.guarantorRelationship || "",
        guarantorPhone: customer.guarantorPhone || "",
        referrerName: customer.referrerName || "",
        referrerPhone: customer.referrerPhone || "",
      })
    } else {
      form.reset({
        firstName: "",
        lastName: "",
        age: 25,
        career: "",
        phone: "",
        village: "",
        district: "",
        province: "",
        guarantorName: "",
        guarantorRelationship: "",
        guarantorPhone: "",
        referrerName: "",
        referrerPhone: "",
      })
    }
  }, [customer, form])

  const handleSubmit = (data: CustomerFormData) => {
    onSubmit(data)
    onOpenChange(false)
    form.reset()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Customer" : "Add New Customer"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update customer information below."
              : "Enter the customer details to add them to the system."}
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
                <div className="grid grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="age"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Age</FieldLabel>
                        <FormControl>
                          <Input type="number" placeholder="25" {...field} />
                        </FormControl>
                        <FormMessage />
                      </Field>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="career"
                    render={({ field }) => (
                      <Field className="col-span-2">
                        <FieldLabel>Career</FieldLabel>
                        <FormControl>
                          <Input placeholder="Enter career" {...field} />
                        </FormControl>
                        <FormMessage />
                      </Field>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel>Phone Number</FieldLabel>
                      <FormControl>
                        <Input placeholder="020-XXXXXXX" {...field} />
                      </FormControl>
                      <FormMessage />
                    </Field>
                  )}
                />
              </FieldGroup>
            </div>

            <Separator />

            {/* Address */}
            <div>
              <h3 className="text-sm font-medium mb-3">Address</h3>
              <FieldGroup>
                <FormField
                  control={form.control}
                  name="village"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel>Village</FieldLabel>
                      <FormControl>
                        <Input placeholder="Enter village name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </Field>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="district"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>District</FieldLabel>
                        <FormControl>
                          <Input placeholder="Enter district" {...field} />
                        </FormControl>
                        <FormMessage />
                      </Field>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="province"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Province</FieldLabel>
                        <FormControl>
                          <Input placeholder="Enter province" {...field} />
                        </FormControl>
                        <FormMessage />
                      </Field>
                    )}
                  />
                </div>
              </FieldGroup>
            </div>

            <Separator />

            {/* Guarantor Information */}
            <div>
              <h3 className="text-sm font-medium mb-3">Guarantor Information (Optional)</h3>
              <FieldGroup>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="guarantorName"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Guarantor Name</FieldLabel>
                        <FormControl>
                          <Input placeholder="Enter guarantor name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </Field>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="guarantorRelationship"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Relationship</FieldLabel>
                        <FormControl>
                          <Input placeholder="e.g., Brother, Spouse" {...field} />
                        </FormControl>
                        <FormMessage />
                      </Field>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="guarantorPhone"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel>Guarantor Phone</FieldLabel>
                      <FormControl>
                        <Input placeholder="020-XXXXXXX" {...field} />
                      </FormControl>
                      <FormMessage />
                    </Field>
                  )}
                />
              </FieldGroup>
            </div>

            <Separator />

            {/* Referrer Information */}
            <div>
              <h3 className="text-sm font-medium mb-3">Referrer Information (Optional)</h3>
              <FieldGroup>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="referrerName"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Referrer Name</FieldLabel>
                        <FormControl>
                          <Input placeholder="Enter referrer name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </Field>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="referrerPhone"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Referrer Phone</FieldLabel>
                        <FormControl>
                          <Input placeholder="020-XXXXXXX" {...field} />
                        </FormControl>
                        <FormMessage />
                      </Field>
                    )}
                  />
                </div>
              </FieldGroup>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Spinner className="mr-2" />}
                {isEditing ? "Save Changes" : "Add Customer"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
