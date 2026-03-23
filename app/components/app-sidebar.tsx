
import { Link, useLocation } from "react-router"
import {
  LayoutDashboard,
  Users,
  UserCog,
  MapPin,
  ShoppingCart,
  Wallet,
  History,
  ChevronDown,
  LogOut,
} from "lucide-react"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarFooter,
  SidebarRail,
  SidebarMenuBadge,
} from "~/components/ui/sidebar"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible"
import { cn } from "~/lib/utils"
import { useData } from "~/lib/data-store"
import { useAuth } from "~/lib/auth-context"
import type { PermissionModule } from "~/types"
import { Avatar, AvatarFallback } from "~/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu"

const navigation = {
  overview: [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
  ],
  management: [
    { name: "Customers", href: "/customers", icon: Users, permissionModule: "customers" as PermissionModule },
    {
      name: "Staff",
      icon: UserCog,
      permissionModule: "staff" as PermissionModule,
      items: [
        { name: "All Staff", href: "/staff" },
        { name: "Roles & Permissions", href: "/staff/roles" },
      ]
    },
    { name: "Projects", href: "/projects", icon: MapPin, badgeKey: "projects" as const, permissionModule: "projects" as PermissionModule },
  ],
  sales: [
    { name: "Purchases", href: "/purchases", icon: ShoppingCart, badgeKey: "purchases" as const, permissionModule: "purchases" as PermissionModule },
  ],
  finance: [
    {
      name: "Finance",
      icon: Wallet,
      permissionModule: "finance" as PermissionModule,
      items: [
        { name: "Transactions", href: "/finance" },
        { name: "Reports", href: "/finance/reports", permissionAction: "edit" as const },
      ]
    },
  ],
  system: [
    { name: "Audit Log", href: "/audit", icon: History, permissionModule: "audit" as PermissionModule },
  ],
}

export function AppSidebar() {
  const pathname = useLocation().pathname
  const { getPendingProjectsCount, getPendingPurchasesCount, roles, hasPermission } = useData()
  const { user, logout } = useAuth()

  const pendingCounts = {
    projects: getPendingProjectsCount(),
    purchases: getPendingPurchasesCount(),
  }

  const userRole = user ? roles.find(r => r.id === user.roleId) : null

  const canView = (module?: PermissionModule) => {
    if (!module || !user) return true
    return hasPermission(user.roleId, module, "view")
  }
  const userInitials = user ? `${user.firstName[0]}${user.lastName[0]}` : "??"

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/"
    return pathname === href
  }

  const isGroupActive = (href: string) => {
    if (href === "/") return pathname === "/"
    return pathname.startsWith(href)
  }

  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link to="/">
                <img
                  src="https://xaosao-local.b-cdn.net/336772283_1649317095528519_4327681191871996231_n_copy-removebg-preview.png"
                  alt="Company Logo"
                  className="size-8 object-contain"
                />
                <div className="flex flex-col gap-0.5 leading-none">
                  <span className="font-semibold text-xs">ນຸໄຊຮຸ່ງເຮືອງຊັບ</span>
                  <span className="text-xs text-muted-foreground">Management</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Overview</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navigation.overview.map((item) => (
                <SidebarMenuItem key={item.name}>
                  <SidebarMenuButton asChild isActive={isActive(item.href)}>
                    <Link to={item.href}>
                      <item.icon className="size-4" />
                      <span>{item.name}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {navigation.management.some(item => canView(item.permissionModule)) && (
        <SidebarGroup>
          <SidebarGroupLabel>Management</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navigation.management.filter(item => canView(item.permissionModule)).map((item) => {
                const badgeCount = 'badgeKey' in item && item.badgeKey ? pendingCounts[item.badgeKey] : 0

                // Item with sub-items (Staff)
                if ('items' in item && item.items) {
                  return (
                    <Collapsible
                      key={item.name}
                      asChild
                      defaultOpen={item.items.some(sub => isGroupActive(sub.href))}
                      className="group/collapsible"
                    >
                      <SidebarMenuItem>
                        <CollapsibleTrigger asChild>
                          <SidebarMenuButton
                            tooltip={item.name}
                            className={cn(
                              item.items.some(sub => isGroupActive(sub.href)) && "bg-sidebar-accent"
                            )}
                          >
                            <item.icon className="size-4" />
                            <span>{item.name}</span>
                            <ChevronDown className="ml-auto size-4 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-180" />
                          </SidebarMenuButton>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <SidebarMenuSub>
                            {item.items.map((subItem) => (
                              <SidebarMenuSubItem key={subItem.name}>
                                <SidebarMenuSubButton asChild isActive={isActive(subItem.href)}>
                                  <Link to={subItem.href}>
                                    <span>{subItem.name}</span>
                                  </Link>
                                </SidebarMenuSubButton>
                              </SidebarMenuSubItem>
                            ))}
                          </SidebarMenuSub>
                        </CollapsibleContent>
                      </SidebarMenuItem>
                    </Collapsible>
                  )
                }

                // Regular item
                return (
                  <SidebarMenuItem key={item.name}>
                    <SidebarMenuButton asChild isActive={'href' in item ? isActive(item.href) : false}>
                      <Link to={'href' in item ? item.href : '#'}>
                        <item.icon className="size-4" />
                        <span>{item.name}</span>
                      </Link>
                    </SidebarMenuButton>
                    {badgeCount > 0 && (
                      <SidebarMenuBadge className="bg-warning text-warning-foreground">
                        {badgeCount}
                      </SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        )}

        {navigation.sales.some(item => canView(item.permissionModule)) && (
        <SidebarGroup>
          <SidebarGroupLabel>Sales</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navigation.sales.filter(item => canView(item.permissionModule)).map((item) => {
                const badgeCount = item.badgeKey ? pendingCounts[item.badgeKey] : 0
                return (
                  <SidebarMenuItem key={item.name}>
                    <SidebarMenuButton asChild isActive={isActive(item.href)}>
                      <Link to={item.href}>
                        <item.icon className="size-4" />
                        <span>{item.name}</span>
                      </Link>
                    </SidebarMenuButton>
                    {badgeCount > 0 && (
                      <SidebarMenuBadge className="bg-warning text-warning-foreground">
                        {badgeCount}
                      </SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        )}

        {navigation.finance.some(item => canView(item.permissionModule)) && (
        <SidebarGroup>
          <SidebarGroupLabel>Finance</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navigation.finance.filter(item => canView(item.permissionModule)).map((item) => (
                <Collapsible
                  key={item.name}
                  asChild
                  defaultOpen={item.items?.some(sub => isGroupActive(sub.href))}
                  className="group/collapsible"
                >
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton
                        tooltip={item.name}
                        className={cn(
                          item.items?.some(sub => isGroupActive(sub.href)) && "bg-sidebar-accent"
                        )}
                      >
                        <item.icon className="size-4" />
                        <span>{item.name}</span>
                        <ChevronDown className="ml-auto size-4 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-180" />
                      </SidebarMenuButton>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {item.items?.filter((subItem) => {
                          if (!('permissionAction' in subItem) || !subItem.permissionAction || !user || !item.permissionModule) return true
                          return hasPermission(user.roleId, item.permissionModule, subItem.permissionAction)
                        }).map((subItem) => (
                          <SidebarMenuSubItem key={subItem.name}>
                            <SidebarMenuSubButton asChild isActive={isActive(subItem.href)}>
                              <Link to={subItem.href}>
                                <span>{subItem.name}</span>
                              </Link>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        )}

        {navigation.system.some(item => canView(item.permissionModule)) && (
        <SidebarGroup>
          <SidebarGroupLabel>System</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navigation.system.filter(item => canView(item.permissionModule)).map((item) => (
                <SidebarMenuItem key={item.name}>
                  <SidebarMenuButton asChild isActive={isActive(item.href)}>
                    <Link to={item.href}>
                      <item.icon className="size-4" />
                      <span>{item.name}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        <SidebarMenu>
          {user && (
            <SidebarMenuItem>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <SidebarMenuButton className="w-full">
                    <Avatar className="size-6">
                      <AvatarFallback className="text-xs bg-primary text-primary-foreground">
                        {userInitials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col items-start text-left">
                      <span className="text-sm font-medium truncate max-w-[120px]">
                        {user.firstName} {user.lastName}
                      </span>
                      <span className="text-xs text-muted-foreground truncate max-w-[120px]">
                        {userRole?.name || "User"}
                      </span>
                    </div>
                  </SidebarMenuButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent side="top" align="start" className="w-56">
                  <DropdownMenuLabel>
                    <div className="flex flex-col">
                      <span>{user.firstName} {user.lastName}</span>
                      <span className="text-xs text-muted-foreground font-normal">{user.email}</span>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
                    <LogOut className="size-4" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>
          )}
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
