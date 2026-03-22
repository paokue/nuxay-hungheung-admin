
import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "~/components/ui/dialog"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Textarea } from "~/components/ui/textarea"
import { Checkbox } from "~/components/ui/checkbox"
import { Label } from "~/components/ui/label"
import { ScrollArea } from "~/components/ui/scroll-area"
import { Badge } from "~/components/ui/badge"
import { FieldGroup, Field, FieldLabel } from "~/components/ui/field"
import type { Role, Permission, PermissionModule, PermissionAction } from "~/types"

interface RoleFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  role: Role | null
  onSubmit: (data: Omit<Role, "id" | "createdAt" | "updatedAt">) => void
}

const modules: { key: PermissionModule; label: string; description: string }[] = [
  { key: "customers", label: "Customers", description: "Customer management" },
  { key: "staff", label: "Staff", description: "Staff management" },
  { key: "projects", label: "Projects", description: "Project and zone management" },
  { key: "purchases", label: "Purchases", description: "Purchase and payment management" },
  { key: "finance", label: "Finance", description: "Financial transactions and reports" },
  { key: "audit", label: "Audit Log", description: "View system audit logs" },
  { key: "settings", label: "Settings", description: "System settings" },
  { key: "roles", label: "Roles", description: "Role and permission management" },
]

const actions: { key: PermissionAction; label: string }[] = [
  { key: "view", label: "View" },
  { key: "create", label: "Create" },
  { key: "edit", label: "Edit" },
  { key: "delete", label: "Delete" },
  { key: "approve", label: "Approve" },
]

const moduleActions: Record<PermissionModule, PermissionAction[]> = {
  customers: ["view", "create", "edit", "delete"],
  staff: ["view", "create", "edit", "delete"],
  projects: ["view", "create", "edit", "delete", "approve"],
  purchases: ["view", "create", "edit", "delete", "approve"],
  finance: ["view", "create", "edit", "delete"],
  audit: ["view"],
  settings: ["view", "edit"],
  roles: ["view", "create", "edit", "delete"],
}

export function RoleForm({ open, onOpenChange, role, onSubmit }: RoleFormProps) {
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [permissions, setPermissions] = useState<Permission[]>([])

  const isEditing = !!role
  const isSystemRole = role?.isSystem ?? false

  useEffect(() => {
    if (role) {
      setName(role.name)
      setDescription(role.description)
      setPermissions(role.permissions)
    } else {
      setName("")
      setDescription("")
      setPermissions(modules.map(m => ({ module: m.key, actions: [] })))
    }
  }, [role, open])

  const handlePermissionChange = (module: PermissionModule, action: PermissionAction, checked: boolean) => {
    setPermissions(prev => {
      const existing = prev.find(p => p.module === module)
      if (existing) {
        return prev.map(p =>
          p.module === module
            ? {
                ...p,
                actions: checked
                  ? [...p.actions, action]
                  : p.actions.filter(a => a !== action),
              }
            : p
        )
      } else {
        return [...prev, { module, actions: checked ? [action] : [] }]
      }
    })
  }

  const hasPermission = (module: PermissionModule, action: PermissionAction) => {
    const perm = permissions.find(p => p.module === module)
    return perm?.actions.includes(action) ?? false
  }

  const handleSelectAll = (module: PermissionModule) => {
    const availableActions = moduleActions[module]
    setPermissions(prev => {
      const existing = prev.find(p => p.module === module)
      if (existing) {
        const allSelected = availableActions.every(a => existing.actions.includes(a))
        return prev.map(p =>
          p.module === module
            ? { ...p, actions: allSelected ? [] : availableActions }
            : p
        )
      } else {
        return [...prev, { module, actions: availableActions }]
      }
    })
  }

  const handleSubmit = () => {
    if (!name.trim()) return

    onSubmit({
      name: name.trim(),
      description: description.trim(),
      permissions: permissions.filter(p => p.actions.length > 0),
      isSystem: isSystemRole,
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Role" : "Create Role"}
            {isSystemRole && (
              <Badge variant="secondary" className="ml-2">
                System Role
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="name">Role Name</FieldLabel>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Regional Manager"
                disabled={isSystemRole}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="description">Description</FieldLabel>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief description of this role's responsibilities"
                rows={2}
              />
            </Field>
          </FieldGroup>

          <div>
            <h4 className="text-sm font-medium mb-4">Permissions</h4>
            <ScrollArea className="h-[320px] rounded-lg border p-4">
              <div className="space-y-6">
                {modules.map((module) => {
                  const availableActions = moduleActions[module.key]
                  const perm = permissions.find(p => p.module === module.key)
                  const selectedCount = perm?.actions.length ?? 0
                  const allSelected = selectedCount === availableActions.length

                  return (
                    <div key={module.key} className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{module.label}</p>
                          <p className="text-xs text-muted-foreground">{module.description}</p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleSelectAll(module.key)}
                          className="text-xs"
                        >
                          {allSelected ? "Deselect All" : "Select All"}
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-4 pl-1">
                        {actions.map((action) => {
                          if (!availableActions.includes(action.key)) return null
                          const isChecked = hasPermission(module.key, action.key)

                          return (
                            <div key={action.key} className="flex items-center gap-2">
                              <Checkbox
                                id={`${module.key}-${action.key}`}
                                checked={isChecked}
                                onCheckedChange={(checked) =>
                                  handlePermissionChange(module.key, action.key, !!checked)
                                }
                              />
                              <Label
                                htmlFor={`${module.key}-${action.key}`}
                                className="text-sm font-normal cursor-pointer"
                              >
                                {action.label}
                              </Label>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            </ScrollArea>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!name.trim()}>
            {isEditing ? "Update Role" : "Create Role"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
