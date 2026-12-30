import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminConfig } from "./config";
import { can, isRole, type Permission } from "./permissions";
export async function adminClient() {
  const config = adminConfig();
  if (!config) throw new Error("Atlas administration is not configured");
  const jar = await cookies();
  return createServerClient(config.url, config.key, {
    cookieOptions: {
      name: "atlas-auth",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
    },
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (items) => {
        // Server Components cannot write cookies; the proxy refreshes sessions.
        try {
          items.forEach(({ name, value, options }) =>
            jar.set(name, value, options),
          );
        } catch {}
      },
    },
  });
}
export async function requireStaff(permission: Permission = "read") {
  const client = await adminClient();
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (error || !user) redirect("/admin/login");
  const { data: staff, error: staffError } = await client
    .from("atlas_staff")
    .select("role,active")
    .eq("user_id", user.id)
    .maybeSingle();
  if (staffError)
    throw new Error(
      "Неуспешна проверка на достъпа. Проверете връзката и миграцията.",
    );
  if (!staff?.active || !isRole(staff.role))
    redirect("/admin/login?reason=access");
  if (!can(staff.role, permission)) redirect("/admin?denied=1");
  return { client, user, role: staff.role };
}
