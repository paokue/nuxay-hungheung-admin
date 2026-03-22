
import { useState } from "react"
import {
  Plus,
  Shield,
  Edit,
  Trash2,
  MoreHorizontal,
  Users,
  Lock,
  Check,
  X,
} from "lucide-react"
import { Button } from "~/components/ui/button"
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
import { Badge } from "~/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "~/components/ui/tooltip"
import { AppHeader } from "~/components/app-header"
import { RoleForm } from "~/components/staff/role-form"
import { useData } from "~/lib/data-store"
import { toast } from "sonner"
import type { Role, PermissionModule, PermissionAction } from "~/types"

const moduleLabels: Record<PermissionModule, string> = {
  customers: "Customers",
  staff: "Staff",
  projects: "Projects",
  purchases: "Purchases",
  finance: "Finance",
  audit: "Audit",
  settings: "Settings",
  roles: "Roles",
}


export default function RolesPage() {
  const { roles, staff, addRole, updateRole, deleteRole } = useData()

  const [formOpen, setFormOpen] = useState(false)
  const [selectedRole, setSelectedRole] = useState<Role | null>(null)

  // Count staff per role
  const staffCountByRole = staff.reduce((acc, s) => {
    acc[s.roleId] = (acc[s.roleId] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const handleAddRole = () => {
    setSelectedRole(null)
    setFormOpen(true)
  }

  const handleEditRole = (role: Role) => {
    setSelectedRole(role)
    setFormOpen(true)
  }

  const handleDeleteRole = (role: Role) => {
    if (role.isSystem) {
      toast.error("System roles cannot be deleted")
      return
    }
    if (staffCountByRole[role.id] > 0) {
      toast.error("Cannot delete role with assigned staff members")
      return
    }
    deleteRole(role.id)
    toast.success(`Role "${role.name}" deleted`)
  }

  const handleFormSubmit = (data: Omit<Role, "id" | "createdAt" | "updatedAt">) => {
    if (selectedRole) {
      updateRole(selectedRole.id, data)
      toast.success(`Role "${data.name}" updated`)
    } else {
      addRole(data)
      toast.success(`Role "${data.name}" created`)
    }
  }

  const getPermissionCount = (role: Role, action: PermissionAction) => {
    return role.permissions.filter(p => p.actions.includes(action)).length
  }

  return (
    <>
      <AppHeader
        breadcrumbs={[
          { label: "Management", href: "#" },
          { label: "Staff", href: "/staff" },
          { label: "Roles & Permissions" },
        ]}
      />

      <div className="flex flex-1 flex-col gap-6 p-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Roles & Permissions</h1>
            <p className="text-sm text-muted-foreground">
              Manage roles and their permissions for system access control.
            </p>
          </div>
          <Button onClick={handleAddRole}>
            <Plus className="size-4" />
            Add Role
          </Button>
        </div>

        {/* Roles Table */}
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Role</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-center">Staff</TableHead>
                <TableHead>Permissions Overview</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {roles.map((role) => (
                <TableRow key={role.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10">
                        {role.isSystem ? (
                          <Lock className="size-4 text-primary" />
                        ) : (
                          <Shield className="size-4 text-primary" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium">{role.name}</p>
                        {role.isSystem && (
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                            System
                          </Badge>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm text-muted-foreground max-w-xs truncate">
                      {role.description}
                    </p>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline">{staffCountByRole[role.id] || 0}</Badge>
                  </TableCell>
                  <TableCell>
                    <TooltipProvider>
                      <div className="flex items-center gap-2 flex-wrap">
                        {(["view", "create", "edit", "delete", "approve"] as PermissionAction[]).map((action) => {
                          const count = getPermissionCount(role, action)
                          if (count === 0) return null

                          return (
                            <Tooltip key={action}>
                              <TooltipTrigger>
                                <Badge
                                  variant="outline"
                                  className={`text-xs ${action === "view"
                                    ? "border-primary/50 text-primary"
                                    : action === "create"
                                      ? "border-success/50 text-success"
                                      : action === "edit"
                                        ? "border-warning/50 text-warning"
                                        : action === "delete"
                                          ? "border-destructive/50 text-destructive"
                                          : "border-primary/50 text-primary"
                                    }`}
                                >
                                  {action.charAt(0).toUpperCase() + action.slice(1)} ({count})
                                </Badge>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="text-xs">
                                  Can {action} {count} module(s)
                                </p>
                              </TooltipContent>
                            </Tooltip>
                          )
                        })}
                      </div>
                    </TooltipProvider>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="size-8">
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleEditRole(role)}>
                          <Edit className="size-4" />
                          Edit
                        </DropdownMenuItem>
                        {!role.isSystem && (
                          <>
                            <DropdownMenuSeparator />
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <DropdownMenuItem
                                  className="text-destructive"
                                  onSelect={(e) => e.preventDefault()}
                                  disabled={staffCountByRole[role.id] > 0}
                                >
                                  <Trash2 className="size-4" />
                                  Delete
                                </DropdownMenuItem>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete Role</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to delete the role "{role.name}"? This action
                                    cannot be undone.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleDeleteRole(role)}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                  >
                                    Delete
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Permission Matrix */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Permission Matrix</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-32">Module</TableHead>
                    {roles.map((role) => (
                      <TableHead key={role.id} className="text-center min-w-24">
                        <div className="flex flex-col items-center gap-1">
                          <span className="text-xs">{role.name}</span>
                        </div>
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Object.entries(moduleLabels).map(([module, label]) => (
                    <TableRow key={module}>
                      <TableCell className="font-medium">{label}</TableCell>
                      {roles.map((role) => {
                        const permission = role.permissions.find(
                          (p) => p.module === module
                        )
                        const actions = permission?.actions || []

                        return (
                          <TableCell key={role.id} className="text-center">
                            {actions.length > 0 ? (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger>
                                    <div className="flex items-center justify-center gap-0.5">
                                      {actions.map((action) => (
                                        <span
                                          key={action}
                                          className={`size-2 rounded-full ${action === "view"
                                            ? "bg-primary"
                                            : action === "create"
                                              ? "bg-success"
                                              : action === "edit"
                                                ? "bg-warning"
                                                : action === "delete"
                                                  ? "bg-destructive"
                                                  : "bg-primary"
                                            }`}
                                        />
                                      ))}
                                    </div>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p className="text-xs">
                                      {actions
                                        .map((a) => a.charAt(0).toUpperCase() + a.slice(1))
                                        .join(", ")}
                                    </p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            ) : (
                              <X className="size-4 text-muted-foreground/30 mx-auto" />
                            )}
                          </TableCell>
                        )
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <span className="size-2 rounded-full bg-primary" /> View
              </span>
              <span className="flex items-center gap-1">
                <span className="size-2 rounded-full bg-success" /> Create
              </span>
              <span className="flex items-center gap-1">
                <span className="size-2 rounded-full bg-warning" /> Edit
              </span>
              <span className="flex items-center gap-1">
                <span className="size-2 rounded-full bg-destructive" /> Delete
              </span>
              <span className="flex items-center gap-1">
                <span className="size-2 rounded-full bg-primary" /> Approve
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Form Modal */}
      <RoleForm
        open={formOpen}
        onOpenChange={setFormOpen}
        role={selectedRole}
        onSubmit={handleFormSubmit}
      />
    </>
  )
}
