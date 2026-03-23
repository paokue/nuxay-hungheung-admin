import { useState, useEffect } from "react"
import { useNavigate } from "react-router"
import { useAuth } from "~/lib/auth-context"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card"
import { FieldGroup, Field, FieldLabel } from "~/components/ui/field"
import { Alert, AlertDescription } from "~/components/ui/alert"
import { Spinner } from "~/components/ui/spinner"
import { Eye, EyeOff, LogIn } from "lucide-react"

export default function LoginPage() {
  const { login, isAuthenticated, isLoading: authLoading } = useAuth()
  const navigate = useNavigate()

  // Auto-fill credentials for demo
  const [email, setEmail] = useState("admin@landsale.com")
  const [password, setPassword] = useState("admin123")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  // Redirect if already authenticated
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate("/", { replace: true })
    }
  }, [isAuthenticated, authLoading, navigate])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      const success = await login(email, password)
      if (success) {
        navigate("/", { replace: true })
      } else {
        setError("Invalid email or password. Please try again.")
      }
    } catch {
      setError("An error occurred. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  // Show loading while checking auth state
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Spinner className="size-8" />
      </div>
    )
  }

  // Don't render login form if already authenticated
  if (isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Spinner className="size-8" />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-primary/10 p-4">
      <div className="w-full max-w-md">
        {/* Login Card */}
        <Card className="border-border/50 shadow-lg">
          <CardHeader className="space-y-1">
            <div className="inline-flex items-center justify-center">
              <img
                src="https://xaosao-local.b-cdn.net/336772283_1649317095528519_4327681191871996231_n-removebg-preview.png"
                alt="Company Logo"
                className="h-28 w-auto"
              />
            </div>
            <CardTitle className="text-xl">ບໍລິສັດນຸໄຊຮຸ່ງເຮືອງຊັບຈຳກັດຜູ້ດຽວ</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="email">Email <span className="text-rose-500">*</span></FieldLabel>
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="password">Password <span className="text-rose-500">*</span></FieldLabel>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                      className="pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <EyeOff className="size-4 text-muted-foreground" />
                      ) : (
                        <Eye className="size-4 text-muted-foreground" />
                      )}
                    </Button>
                  </div>
                </Field>
              </FieldGroup>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Spinner className="size-4" />
                    Signing in...
                  </>
                ) : (
                  <>
                    <LogIn className="size-4" />
                    Sign In
                  </>
                )}
              </Button>
            </form>

            {/* Demo Credentials */}
            <div className="mt-6 pt-6 border-t">
              <p className="text-sm text-muted-foreground text-center mb-3">
                Demo Accounts
              </p>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between p-2 rounded-md bg-muted/50">
                  <div>
                    <span className="font-medium">Admin:</span>{" "}
                    <span className="text-muted-foreground">admin@landsale.com / admin123</span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 text-xs"
                    onClick={() => {
                      setEmail("admin@landsale.com")
                      setPassword("admin123")
                    }}
                  >
                    Use
                  </Button>
                </div>
                <div className="flex items-center justify-between p-2 rounded-md bg-muted/50">
                  <div>
                    <span className="font-medium">Manager:</span>{" "}
                    <span className="text-muted-foreground">manager@landsale.com / manager123</span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 text-xs"
                    onClick={() => {
                      setEmail("manager@landsale.com")
                      setPassword("manager123")
                    }}
                  >
                    Use
                  </Button>
                </div>
                <div className="flex items-center justify-between p-2 rounded-md bg-muted/50">
                  <div>
                    <span className="font-medium">Super Admin:</span>{" "}
                    <span className="text-muted-foreground">superadmin@landsale.com / super123</span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 text-xs"
                    onClick={() => {
                      setEmail("superadmin@landsale.com")
                      setPassword("super123")
                    }}
                  >
                    Use
                  </Button>
                </div>
                <div className="flex items-center justify-between p-2 rounded-md bg-muted/50">
                  <div>
                    <span className="font-medium">Finance:</span>{" "}
                    <span className="text-muted-foreground">finance@landsale.com / finance123</span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 text-xs"
                    onClick={() => {
                      setEmail("finance@landsale.com")
                      setPassword("finance123")
                    }}
                  >
                    Use
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground mt-6">
          Land Sale Management System v1.0
        </p>
      </div>
    </div>
  )
}
