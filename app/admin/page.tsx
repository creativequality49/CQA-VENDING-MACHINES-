import { redirect } from "next/navigation";

// Compatibility entrypoint only. Tenant-scoped owner controls and authenticated
// data remain in the Supabase-backed dashboard; this is not a global admin role.
export default function AdminPage() {
  redirect("/owner/dashboard");
}
