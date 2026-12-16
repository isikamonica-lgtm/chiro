import { Bike, ShieldCheck, Store } from "lucide-react";

// Match the roles and guarded routes supported by the API and App.tsx.
export function workspaceForRole(role: string | undefined) {
  switch (role?.toUpperCase()) {
    case "VENDOR":
      return { to: "/vendor", label: "Vendor workspace", icon: Store };
    case "RIDER":
      return { to: "/tasker", label: "Tasker & delivery workspace", icon: Bike };
    case "ADMIN":
      return { to: "/admin", label: "Admin workspace", icon: ShieldCheck };
    default:
      return null;
  }
}
