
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
import type { Zone, ZoneStatus } from "~/types"

const zoneSchema = z.object({
  name: z.string().min(1, "Zone name is required"),
  pricePerSqm: z.coerce.number().min(1, "Price per sqm is required"),
  totalArea: z.coerce.number().min(1, "Total area is required"),
  soldArea: z.coerce.number().min(0, "Sold area must be positive"),
  status: z.enum(["available", "reserved", "sold_out"] as const),
})

type ZoneFormData = z.infer<typeof zoneSchema>

interface ZoneFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  zone?: Zone | null
  projectName: string
  onSubmit: (data: ZoneFormData) => void
}

const statusOptions: { value: ZoneStatus; label: string }[] = [
  { value: "available", label: "Available" },
  { value: "reserved", label: "Reserved" },
  { value: "sold_out", label: "Sold Out" },
]

export function ZoneForm({ open, onOpenChange, zone, projectName, onSubmit }: ZoneFormProps) {
  const form = useForm<ZoneFormData>({
    resolver: zodResolver(zoneSchema),
    defaultValues: {
      name: "",
      pricePerSqm: 0,
      totalArea: 0,
      soldArea: 0,
      status: "available",
    },
  })

  const isEditing = !!zone

  useEffect(() => {
    if (zone) {
      form.reset({
        name: zone.name,
        pricePerSqm: zone.pricePerSqm,
        totalArea: zone.totalArea,
        soldArea: zone.soldArea,
        status: zone.status,
      })
    } else {
      form.reset({
        name: "",
        pricePerSqm: 0,
        totalArea: 0,
        soldArea: 0,
        status: "available",
      })
    }
  }, [zone, form])

  const handleSubmit = (data: ZoneFormData) => {
    onSubmit(data)
    onOpenChange(false)
    form.reset()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Zone" : "Add New Zone"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? `Update zone information for ${projectName}.`
              : `Add a new zone to ${projectName}.`}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FieldGroup>
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <Field>
                    <FieldLabel>Zone Name</FieldLabel>
                    <FormControl>
                      <Input placeholder="e.g., Zone A, Zone B" {...field} />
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
                    <FieldLabel>Price per m² (KIP)</FieldLabel>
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
                  name="soldArea"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel>Sold Area (m²)</FieldLabel>
                      <FormControl>
                        <Input type="number" placeholder="0" {...field} />
                      </FormControl>
                      <FormMessage />
                    </Field>
                  )}
                />
              </div>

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
            </FieldGroup>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Spinner className="mr-2" />}
                {isEditing ? "Save Changes" : "Add Zone"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
