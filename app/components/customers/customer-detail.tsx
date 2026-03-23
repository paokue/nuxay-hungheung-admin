
import { User, Phone, MapPin, Shield, UserPlus, Calendar, Edit, Trash2 } from "lucide-react"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "~/components/ui/sheet"
import { Button } from "~/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card"
import { Badge } from "~/components/ui/badge"
import { Separator } from "~/components/ui/separator"
import { Avatar, AvatarFallback } from "~/components/ui/avatar"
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
import type { Customer, Purchase } from "~/types"
import { formatDate } from "~/lib/currency"

interface CustomerDetailProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  customer: Customer | null
  purchases?: Purchase[]
  onEdit?: () => void
  onDelete?: () => void
}

export function CustomerDetail({
  open,
  onOpenChange,
  customer,
  purchases = [],
  onEdit,
  onDelete,
}: CustomerDetailProps) {
  if (!customer) return null

  const initials = `${customer.firstName[0]}${customer.lastName[0]}`.toUpperCase()
  const customerPurchases = purchases.filter(p => p.customerId === customer.id)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto p-4">
        <SheetHeader className="text-left">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <Avatar className="size-16">
                <AvatarFallback className="bg-primary text-primary-foreground text-xl">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div>
                <SheetTitle className="text-xl">
                  {customer.firstName} {customer.lastName}
                </SheetTitle>
                <SheetDescription className="flex items-center gap-2 mt-1">
                  <Badge variant="secondary">{customer.career}</Badge>
                  <span className="text-muted-foreground">Age: {customer.age}</span>
                </SheetDescription>
              </div>
            </div>
          </div>
        </SheetHeader>

        <div className="space-y-2">
          {(onEdit || onDelete) && (
            <div className="w-full flex gap-2 items-end justify-end">
              {onEdit && (
                <Button variant="outline" className="w-auto flex-1" onClick={onEdit}>
                  <Edit className="size-4" />
                  Edit
                </Button>
              )}
              {onDelete && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" className="flex-1">
                      <Trash2 className="size-4" />
                      Delete
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Customer</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to delete {customer.firstName} {customer.lastName}?
                        This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={onDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          )}

          <Separator />

          {/* Contact Information */}
          <Card className="rounded-md border border-white shadow-none">
            <CardHeader>
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <User className="size-4" />
                Contact Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3">
                <Phone className="size-4 text-muted-foreground" />
                <span>{customer.phone}</span>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="size-4 text-muted-foreground mt-0.5" />
                <div>
                  <p>{customer.village}</p>
                  <p className="text-sm text-muted-foreground">
                    {customer.district}, {customer.province}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Guarantor Information */}
          {(customer.guarantorName || customer.guarantorPhone) && (
            <Card className="rounded-md border border-white shadow-none">
              <CardHeader>
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Shield className="size-4" />
                  Guarantor
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {customer.guarantorName && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Name</span>
                    <span>{customer.guarantorName}</span>
                  </div>
                )}
                {customer.guarantorRelationship && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Relationship</span>
                    <span>{customer.guarantorRelationship}</span>
                  </div>
                )}
                {customer.guarantorPhone && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Phone</span>
                    <span>{customer.guarantorPhone}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Referrer Information */}
          {(customer.referrerName || customer.referrerPhone) && (
            <Card className="rounded-md border border-white shadow-none">
              <CardHeader>
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <UserPlus className="size-4" />
                  Referrer
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {customer.referrerName && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Name</span>
                    <span>{customer.referrerName}</span>
                  </div>
                )}
                {customer.referrerPhone && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Phone</span>
                    <span>{customer.referrerPhone}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Purchases */}
          <Card className="rounded-md border border-white shadow-none">
            <CardHeader>
              <CardTitle className="text-sm font-medium">
                Purchases ({customerPurchases.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {customerPurchases.length > 0 ? (
                <div className="space-y-3">
                  {customerPurchases.map((purchase) => (
                    <div
                      key={purchase.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                    >
                      <div>
                        <p className="font-medium text-sm">{purchase.id}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(purchase.createdAt)}
                        </p>
                      </div>
                      <Badge
                        variant={
                          purchase.status === "completed"
                            ? "default"
                            : purchase.status === "late"
                              ? "destructive"
                              : "secondary"
                        }
                      >
                        {purchase.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No purchases yet
                </p>
              )}
            </CardContent>
          </Card>

          {/* System Info */}
          <Card className="rounded-md border border-white shadow-none">
            <CardHeader>
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Calendar className="size-4" />
                System Info
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Created</span>
                <span>{formatDate(customer.createdAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Updated</span>
                <span>{formatDate(customer.updatedAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">ID</span>
                <span className="font-mono text-xs">{customer.id}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </SheetContent>
    </Sheet>
  )
}
