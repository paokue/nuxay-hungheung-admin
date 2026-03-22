import { type RouteConfig, route, layout } from "@react-router/dev/routes";

export default [
  route("login", "routes/login.tsx"),
  layout("routes/dashboard/dashboard-layout.tsx", [
    route("/", "routes/dashboard/home.tsx", { index: true }),
    route("customers", "routes/dashboard/customers.tsx"),
    route("purchases", "routes/dashboard/purchases.tsx"),
    route("projects", "routes/dashboard/projects.tsx"),
    route("staff", "routes/dashboard/staff.tsx"),
    route("staff/roles", "routes/dashboard/staff-roles.tsx"),
    route("finance", "routes/dashboard/finance.tsx"),
    route("finance/reports", "routes/dashboard/finance-reports.tsx"),
    route("audit", "routes/dashboard/audit.tsx"),
  ]),
] satisfies RouteConfig;
