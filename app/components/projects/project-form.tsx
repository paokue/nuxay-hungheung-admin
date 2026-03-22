
import { useMemo, useState, useCallback } from "react"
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
import { Separator } from "~/components/ui/separator"
import { Alert, AlertDescription } from "~/components/ui/alert"
import { Info, Upload, X, MapPin } from "lucide-react"
import type { Project, ProjectStatus, Staff } from "~/types"

const projectSchema = z.object({
  name: z.string().min(1, "Project name is required"),
  village: z.string().min(1, "Village is required"),
  district: z.string().min(1, "District is required"),
  province: z.string().min(1, "Province is required"),
  description: z.string().min(1, "Description is required"),
  googleMapLink: z.string().url("Please enter a valid URL").optional().or(z.literal("")),
  designImage: z.string().optional(),
  status: z.enum(["draft", "open", "closed", "sold_out"] as const),
  createdBy: z.string().min(1, "Created by is required"),
})

type ProjectFormData = z.infer<typeof projectSchema>

interface ProjectFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  project?: Project | null
  staff: Staff[]
  onSubmit: (data: ProjectFormData) => void
}

const statusOptions: { value: ProjectStatus; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
  { value: "sold_out", label: "Sold Out" },
]

// Inner form component that handles form state
function ProjectFormInner({ 
  project, 
  admins, 
  onSubmit, 
  onClose 
}: { 
  project?: Project | null
  admins: Staff[]
  onSubmit: (data: ProjectFormData) => void
  onClose: () => void
}) {
  const defaultAdminId = admins[0]?.id || ""
  
  const [imagePreview, setImagePreview] = useState<string | null>(
    project?.designImage || null
  )
  
  const form = useForm<ProjectFormData>({
    resolver: zodResolver(projectSchema),
    defaultValues: project ? {
      name: project.name,
      village: project.village,
      district: project.district,
      province: project.province,
      description: project.description,
      googleMapLink: project.googleMapLink || "",
      designImage: project.designImage || "",
      status: project.status,
      createdBy: project.createdBy,
    } : {
      name: "",
      village: "",
      district: "",
      province: "",
      description: "",
      googleMapLink: "",
      designImage: "",
      status: "draft",
      createdBy: defaultAdminId,
    },
  })

  const isEditing = !!project

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        const base64 = reader.result as string
        setImagePreview(base64)
        form.setValue("designImage", base64)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleRemoveImage = () => {
    setImagePreview(null)
    form.setValue("designImage", "")
  }

  const handleSubmit = (data: ProjectFormData) => {
    onSubmit(data)
    onClose()
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
        {!isEditing && (
          <Alert>
            <Info className="size-4" />
            <AlertDescription>
              New projects require manager approval before they can be published.
            </AlertDescription>
          </Alert>
        )}

        {/* Project Information */}
        <FieldGroup>
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <Field>
                <FieldLabel>Project Name</FieldLabel>
                <FormControl>
                  <Input placeholder="Enter project name" {...field} />
                </FormControl>
                <FormMessage />
              </Field>
            )}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <Field>
                  <FieldLabel>Status</FieldLabel>
                  <Select onValueChange={field.onChange} value={field.value} disabled={!isEditing}>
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
            <FormField
              control={form.control}
              name="createdBy"
              render={({ field }) => (
                <Field>
                  <FieldLabel>Created By</FieldLabel>
                  <Select onValueChange={field.onChange} value={field.value} disabled={isEditing}>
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
          </div>
        </FieldGroup>

        <Separator />

        {/* Location */}
        <div>
          <h3 className="text-sm font-medium mb-3">Location</h3>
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
            <FormField
              control={form.control}
              name="googleMapLink"
              render={({ field }) => (
                <Field>
                  <FieldLabel>Google Map Link</FieldLabel>
                  <FormControl>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                      <Input placeholder="https://maps.google.com/..." className="pl-9" {...field} />
                    </div>
                  </FormControl>
                  <FormMessage />
                </Field>
              )}
            />
          </FieldGroup>
        </div>

        <Separator />

        {/* Design Image */}
        <div>
          <h3 className="text-sm font-medium mb-3">Project Design</h3>
          <Field>
            <FieldLabel>Design Image</FieldLabel>
            <div className="space-y-3">
              {imagePreview ? (
                <div className="relative inline-block">
                  <img
                    src={imagePreview}
                    alt="Design preview"
                    className="max-h-48 rounded-lg border object-cover"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute -top-2 -right-2 size-6"
                    onClick={handleRemoveImage}
                  >
                    <X className="size-3" />
                  </Button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <Upload className="size-8 mb-2 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Click to upload design image
                    </p>
                    <p className="text-xs text-muted-foreground">
                      PNG, JPG up to 5MB
                    </p>
                  </div>
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={handleImageUpload}
                  />
                </label>
              )}
            </div>
          </Field>
        </div>

        <Separator />

        {/* Description */}
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <Field>
              <FieldLabel>Description</FieldLabel>
              <FormControl>
                <Textarea
                  placeholder="Enter project description..."
                  className="min-h-20"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </Field>
          )}
        />

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <Spinner className="mr-2" />}
            {isEditing ? "Save Changes" : "Submit for Approval"}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  )
}

export function ProjectForm({ open, onOpenChange, project, staff, onSubmit }: ProjectFormProps) {
  const admins = useMemo(() => {
    return staff.filter(s => s.roleId === "role-admin" && s.status === "active")
  }, [staff])

  const handleClose = useCallback(() => {
    onOpenChange(false)
  }, [onOpenChange])

  // Use key to force remount when project changes - this avoids useEffect entirely
  const formKey = project?.id || "new"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{project ? "Edit Project" : "Add New Project"}</DialogTitle>
          <DialogDescription>
            {project
              ? "Update project information below."
              : "Enter the project details. It will be sent for manager approval."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <ProjectFormInner
            key={formKey}
            project={project}
            admins={admins}
            onSubmit={onSubmit}
            onClose={handleClose}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
