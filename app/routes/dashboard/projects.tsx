
import { useState, useMemo } from "react"
import {
  Plus,
  Search,
  MoreHorizontal,
  Edit,
  Trash2,
  ChevronDown,
  ChevronRight,
  MapPin,
  Layers,
  Building2,
  SquareStack,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Map,
  Image as ImageIcon,
  ExternalLink,
} from "lucide-react"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Textarea } from "~/components/ui/textarea"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { Badge } from "~/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card"
import { Progress } from "~/components/ui/progress"
import { Alert, AlertDescription } from "~/components/ui/alert"
import { AppHeader } from "~/components/app-header"
import { ProjectForm } from "~/components/projects/project-form"
import { ZoneForm } from "~/components/projects/zone-form"
import { useData } from "~/lib/data-store"
import { formatCurrency, formatNumber, formatDate } from "~/lib/currency"
import { toast } from "sonner"
import { cn } from "~/lib/utils"
import { useAuth } from "~/lib/auth-context"
import type { Project, Zone, ProjectStatus, ApprovalStatus } from "~/types"

const projectStatusConfig: Record<ProjectStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  draft: { label: "Draft", variant: "outline" },
  open: { label: "Open", variant: "default" },
  closed: { label: "Closed", variant: "secondary" },
  sold_out: { label: "Sold Out", variant: "destructive" },
}

const approvalStatusConfig: Record<ApprovalStatus, { label: string; color: string; icon: typeof CheckCircle }> = {
  pending: { label: "Pending Approval", color: "bg-warning/10 text-warning border-warning/20", icon: Clock },
  approved: { label: "Approved", color: "bg-success/10 text-success border-success/20", icon: CheckCircle },
  rejected: { label: "Rejected", color: "bg-destructive/10 text-destructive border-destructive/20", icon: XCircle },
}

const zoneStatusConfig: Record<string, { label: string; color: string }> = {
  available: { label: "Available", color: "bg-success/10 text-success border-success/20" },
  reserved: { label: "Reserved", color: "bg-warning/10 text-warning border-warning/20" },
  sold_out: { label: "Sold Out", color: "bg-muted text-muted-foreground" },
}

export default function ProjectsPage() {
  const { projects, staff, addProject, updateProject, deleteProject, addZone, updateZone, deleteZone, approveProject, rejectProject, getStaff, hasPermission } =
    useData()
  const { user } = useAuth()

  const canCreate = user ? hasPermission(user.roleId, "projects", "create") : false
  const canEdit = user ? hasPermission(user.roleId, "projects", "edit") : false
  const canDelete = user ? hasPermission(user.roleId, "projects", "delete") : false
  const canApprove = user ? hasPermission(user.roleId, "projects", "approve") : false

  // UI State
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [approvalFilter, setApprovalFilter] = useState<string>("all")
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set())

  // Modal State
  const [projectFormOpen, setProjectFormOpen] = useState(false)
  const [zoneFormOpen, setZoneFormOpen] = useState(false)
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)
  const [selectedZone, setSelectedZone] = useState<Zone | null>(null)

  // Approval Modal State
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false)
  const [projectToReject, setProjectToReject] = useState<Project | null>(null)
  const [rejectionReason, setRejectionReason] = useState("")

  // Image Preview Modal State
  const [imagePreviewOpen, setImagePreviewOpen] = useState(false)
  const [previewImage, setPreviewImage] = useState<string | null>(null)
  const [previewProjectName, setPreviewProjectName] = useState("")

  // Calculate stats
  const stats = useMemo(() => {
    const totalProjects = projects.length
    const totalZones = projects.reduce((sum, p) => sum + p.zones.length, 0)
    const totalArea = projects.reduce(
      (sum, p) => sum + p.zones.reduce((zSum, z) => zSum + z.totalArea, 0),
      0
    )
    const pendingApproval = projects.filter(p => p.approvalStatus === "pending").length

    return { totalProjects, totalZones, totalArea, pendingApproval }
  }, [projects])

  // Filter projects
  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const matchesSearch =
        search === "" || project.name.toLowerCase().includes(search.toLowerCase())
      const matchesStatus = statusFilter === "all" || project.status === statusFilter
      const matchesApproval = approvalFilter === "all" || project.approvalStatus === approvalFilter

      return matchesSearch && matchesStatus && matchesApproval
    })
  }, [projects, search, statusFilter, approvalFilter])

  // Toggle project expansion
  const toggleProject = (projectId: string) => {
    setExpandedProjects((prev) => {
      const next = new Set(prev)
      if (next.has(projectId)) {
        next.delete(projectId)
      } else {
        next.add(projectId)
      }
      return next
    })
  }

  // Project CRUD
  const handleAddProject = () => {
    setSelectedProject(null)
    setProjectFormOpen(true)
  }

  const handleEditProject = (project: Project) => {
    setSelectedProject(project)
    setProjectFormOpen(true)
  }

  const handleDeleteProject = (project: Project) => {
    deleteProject(project.id)
    toast.success(`Project "${project.name}" deleted`)
  }

  const handleProjectSubmit = (data: Omit<Project, "id" | "zones" | "createdAt" | "updatedAt" | "approvalStatus">) => {
    if (selectedProject) {
      updateProject(selectedProject.id, data)
      toast.success(`Project "${data.name}" updated`)
    } else {
      addProject(data)
      toast.success(`Project "${data.name}" created and sent for approval`)
    }
  }

  // Approval handlers
  const handleApproveProject = (project: Project) => {
    // Using first manager for demo - in real app would use logged-in user
    const manager = staff.find(s => s.roleId === "role-manager" && s.status === "active")
    if (manager) {
      approveProject(project.id, manager.id)
      toast.success(`Project "${project.name}" approved and published`)
    }
  }

  const handleOpenRejectDialog = (project: Project) => {
    setProjectToReject(project)
    setRejectionReason("")
    setRejectDialogOpen(true)
  }

  const handleRejectProject = () => {
    if (!projectToReject || !rejectionReason.trim()) return

    const manager = staff.find(s => s.roleId === "role-manager" && s.status === "active")
    if (manager) {
      rejectProject(projectToReject.id, manager.id, rejectionReason)
      toast.success(`Project "${projectToReject.name}" rejected`)
    }
    setRejectDialogOpen(false)
    setProjectToReject(null)
    setRejectionReason("")
  }

  // Zone CRUD
  const handleAddZone = (project: Project) => {
    setSelectedProject(project)
    setSelectedZone(null)
    setZoneFormOpen(true)
  }

  const handleEditZone = (project: Project, zone: Zone) => {
    setSelectedProject(project)
    setSelectedZone(zone)
    setZoneFormOpen(true)
  }

  const handleDeleteZone = (project: Project, zone: Zone) => {
    deleteZone(project.id, zone.id)
    toast.success(`Zone "${zone.name}" deleted from ${project.name}`)
  }

  const handleZoneSubmit = (
    data: Omit<Zone, "id" | "projectId" | "createdAt" | "updatedAt">
  ) => {
    if (!selectedProject) return

    if (selectedZone) {
      updateZone(selectedProject.id, selectedZone.id, data)
      toast.success(`Zone "${data.name}" updated`)
    } else {
      addZone(selectedProject.id, data)
      toast.success(`Zone "${data.name}" added to ${selectedProject.name}`)
    }
  }

  // Image Preview Handler
  const handleOpenImagePreview = (imageSrc: string, projectName: string) => {
    setPreviewImage(imageSrc)
    setPreviewProjectName(projectName)
    setImagePreviewOpen(true)
  }

  const statCards = [
    { title: "Total Projects", value: stats.totalProjects, icon: Building2 },
    { title: "Total Zones", value: stats.totalZones, icon: SquareStack },
    { title: "Total Area", value: `${formatNumber(stats.totalArea)} m²`, icon: MapPin },
    { title: "Pending Approval", value: stats.pendingApproval, icon: Clock, isWarning: stats.pendingApproval > 0 },
  ]

  return (
    <>
      <AppHeader
        breadcrumbs={[{ label: "Management", href: "#" }, { label: "Projects" }]}
      />

      <div className="flex flex-1 flex-col gap-6 p-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Projects</h1>
            <p className="text-sm text-muted-foreground">
              Manage land projects and zones for sale.
            </p>
          </div>
          {canCreate && (
            <Button onClick={handleAddProject}>
              <Plus className="size-4" />
              Add Project
            </Button>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {statCards.map((stat) => (
            <Card key={stat.title} className="py-3 px-2">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <stat.icon className={cn("size-4", stat.isWarning ? "text-warning" : "text-muted-foreground")} />
              </CardHeader>
              <CardContent>
                <div className={cn("text-2xl font-bold", stat.isWarning && "text-warning")}>{stat.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search projects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-4">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-36">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
                <SelectItem value="sold_out">Sold Out</SelectItem>
              </SelectContent>
            </Select>
            <Select value={approvalFilter} onValueChange={setApprovalFilter}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="All Approvals" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Approvals</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Projects List */}
        <div className="space-y-4">
          {filteredProjects.length > 0 ? (
            filteredProjects.map((project) => {
              const isExpanded = expandedProjects.has(project.id)
              const totalArea = project.zones.reduce((sum, z) => sum + z.totalArea, 0)
              const soldArea = project.zones.reduce((sum, z) => sum + z.soldArea, 0)
              const progress = totalArea > 0 ? (soldArea / totalArea) * 100 : 0
              const statusConfig = projectStatusConfig[project.status] || projectStatusConfig.draft
              const approvalStatus: "pending" | "approved" | "rejected" = project.approvalStatus && approvalStatusConfig[project.approvalStatus] ? project.approvalStatus : "pending"
              const approvalConfig = approvalStatusConfig[approvalStatus] || approvalStatusConfig.pending
              const ApprovalIcon = approvalConfig?.icon || Clock
              const createdByStaff = getStaff(project.createdBy)
              const approvedByStaff = project.approvedBy ? getStaff(project.approvedBy) : null

              return (
                <Card key={project.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div
                        className="flex items-center gap-3 cursor-pointer flex-1"
                        onClick={() => toggleProject(project.id)}
                      >
                        <Button variant="ghost" size="icon" className="size-8 shrink-0">
                          {isExpanded ? (
                            <ChevronDown className="size-4" />
                          ) : (
                            <ChevronRight className="size-4" />
                          )}
                        </Button>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <CardTitle className="text-lg">{project.name}</CardTitle>
                            <Badge variant={statusConfig.variant}>{statusConfig.label}</Badge>
                            <Badge className={cn("border", approvalConfig.color)}>
                              <ApprovalIcon className="mr-1 size-3" />
                              {approvalConfig.label}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                            <MapPin className="size-3" />
                            {project.village}, {project.district}, {project.province}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Created by {createdByStaff ? `${createdByStaff.firstName} ${createdByStaff.lastName}` : "Unknown"}
                            {approvedByStaff && project.approvalStatus === "approved" && (
                              <> | Approved by {approvedByStaff.firstName} {approvedByStaff.lastName} on {formatDate(project.approvedAt!)}</>
                            )}
                          </p>
                          {/* Map and Design Image Buttons */}
                          <div className="flex items-center gap-2 mt-2">
                            {project.googleMapLink && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  window.open(project.googleMapLink, "_blank")
                                }}
                              >
                                <Map className="mr-1 size-3" />
                                View Map
                                <ExternalLink className="ml-1 size-3" />
                              </Button>
                            )}
                            {project.designImage && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleOpenImagePreview(project.designImage!, project.name)
                                }}
                              >
                                <ImageIcon className="mr-1 size-3" />
                                View Design
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {/* Approval Actions */}
                        {canApprove && project.approvalStatus === "pending" && (
                          <div className="flex items-center gap-1">
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-success border-success hover:bg-success/10"
                              onClick={() => handleApproveProject(project)}
                            >
                              <CheckCircle className="mr-1 size-4" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-destructive border-destructive hover:bg-destructive/10"
                              onClick={() => handleOpenRejectDialog(project)}
                            >
                              <XCircle className="mr-1 size-4" />
                              Reject
                            </Button>
                          </div>
                        )}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="size-8">
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {canCreate && project.approvalStatus === "approved" && (
                              <DropdownMenuItem onClick={() => handleAddZone(project)}>
                                <Plus className="size-4" />
                                Add Zone
                              </DropdownMenuItem>
                            )}
                            {canEdit && (
                              <DropdownMenuItem onClick={() => handleEditProject(project)}>
                                <Edit className="size-4" />
                                Edit Project
                              </DropdownMenuItem>
                            )}
                            {canDelete && (
                              <>
                                <DropdownMenuSeparator />
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <DropdownMenuItem
                                      className="text-destructive"
                                      onSelect={(e) => e.preventDefault()}
                                    >
                                      <Trash2 className="size-4" />
                                      Delete Project
                                    </DropdownMenuItem>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Delete Project</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Are you sure you want to delete {project.name}? This will also
                                        delete all zones within this project. This action cannot be
                                        undone.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => handleDeleteProject(project)}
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
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {/* Rejection Reason */}
                    {project.approvalStatus === "rejected" && project.rejectionReason && (
                      <Alert variant="destructive" className="mb-4">
                        <AlertTriangle className="size-4" />
                        <AlertDescription>
                          <strong>Rejection Reason:</strong> {project.rejectionReason}
                        </AlertDescription>
                      </Alert>
                    )}

                    {/* Project Progress */}
                    <div className="space-y-2 mb-4">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">
                          {project.zones.length} zone{project.zones.length !== 1 ? "s" : ""}
                        </span>
                        <span className="font-medium">{progress.toFixed(0)}% sold</span>
                      </div>
                      <Progress value={progress} className="h-2" />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Sold: {formatNumber(soldArea)} m²</span>
                        <span>Total: {formatNumber(totalArea)} m²</span>
                      </div>
                    </div>

                    {/* Zones */}
                    {isExpanded && (
                      <div className="mt-4 space-y-3 border-t pt-4">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-medium">Zones</h4>
                          {canCreate && project.approvalStatus === "approved" && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleAddZone(project)}
                            >
                              <Plus className="mr-1 size-3" />
                              Add Zone
                            </Button>
                          )}
                        </div>

                        {project.zones.length > 0 ? (
                          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                            {project.zones.map((zone) => {
                              const zoneProgress =
                                zone.totalArea > 0 ? (zone.soldArea / zone.totalArea) * 100 : 0
                              const zoneConfig = zoneStatusConfig[zone.status]

                              return (
                                <div
                                  key={zone.id}
                                  className="rounded-lg border bg-card p-4 space-y-3"
                                >
                                  <div className="flex items-start justify-between">
                                    <div>
                                      <p className="font-medium">{zone.name}</p>
                                      <p className="text-xs text-muted-foreground">
                                        {formatCurrency(zone.pricePerSqm, "KIP")}/m²
                                      </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <Badge className={cn("border", zoneConfig.color)}>
                                        {zoneConfig.label}
                                      </Badge>
                                      <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                          <Button variant="ghost" size="icon" className="size-7">
                                            <MoreHorizontal className="size-4" />
                                          </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                          {canEdit && (
                                            <DropdownMenuItem
                                              onClick={() => handleEditZone(project, zone)}
                                            >
                                              <Edit className="size-4" />
                                              Edit
                                            </DropdownMenuItem>
                                          )}
                                          {canDelete && (
                                            <>
                                              <DropdownMenuSeparator />
                                              <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                  <DropdownMenuItem
                                                    className="text-destructive"
                                                    onSelect={(e) => e.preventDefault()}
                                                  >
                                                    <Trash2 className="size-4" />
                                                    Delete
                                                  </DropdownMenuItem>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                  <AlertDialogHeader>
                                                    <AlertDialogTitle>Delete Zone</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                      Are you sure you want to delete {zone.name}?
                                                      This action cannot be undone.
                                                    </AlertDialogDescription>
                                                  </AlertDialogHeader>
                                                  <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                    <AlertDialogAction
                                                      onClick={() => handleDeleteZone(project, zone)}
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
                                    </div>
                                  </div>
                                  <div className="space-y-1">
                                    <Progress value={zoneProgress} className="h-1.5" />
                                    <div className="flex justify-between text-xs text-muted-foreground">
                                      <span>{formatNumber(zone.soldArea)} sold</span>
                                      <span>{formatNumber(zone.totalArea)} m² total</span>
                                    </div>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground text-center py-4">
                            No zones yet. {project.approvalStatus === "approved" ? "Add your first zone to this project." : "Project must be approved first."}
                          </p>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )
            })
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Building2 className="size-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-1">No projects found</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {search || statusFilter !== "all" || approvalFilter !== "all"
                    ? "Try adjusting your search or filter criteria."
                    : "Get started by creating your first project."}
                </p>
                {canCreate && !search && statusFilter === "all" && approvalFilter === "all" && (
                  <Button onClick={handleAddProject}>
                    <Plus className="size-4" />
                    Add Project
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Modals */}
      <ProjectForm
        open={projectFormOpen}
        onOpenChange={setProjectFormOpen}
        project={selectedProject}
        staff={staff}
        onSubmit={handleProjectSubmit}
      />

      {selectedProject && (
        <ZoneForm
          open={zoneFormOpen}
          onOpenChange={setZoneFormOpen}
          zone={selectedZone}
          onSubmit={handleZoneSubmit}
        />
      )}

      {/* Rejection Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Project</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting &quot;{projectToReject?.name}&quot;. This will be visible to the creator.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Textarea
              placeholder="Enter rejection reason..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              rows={4}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleRejectProject}
              disabled={!rejectionReason.trim()}
            >
              Reject Project
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Image Preview Dialog */}
      <Dialog open={imagePreviewOpen} onOpenChange={setImagePreviewOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Project Design - {previewProjectName}</DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center p-4">
            {previewImage && (
              <img
                src={previewImage}
                alt={`${previewProjectName} design`}
                className="max-h-[70vh] w-auto rounded-lg object-contain"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
