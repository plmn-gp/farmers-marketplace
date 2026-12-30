"use server";
import { redirect } from "next/navigation";
import { adminClient } from "@/admin/auth";
import { adminConfig } from "@/admin/config";
export async function login(
  _previous: { message: string; email: string },
  form: FormData,
) {
  const email = String(form.get("email") || "").trim();
  const password = String(form.get("password") || "");
  if (!adminConfig())
    return { message: "Административната връзка още не е настроена.", email };
  if (!email || !password || email.length > 254 || password.length > 1024)
    return { message: "Въведете имейл и парола.", email };
  const client = await adminClient();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error)
    return {
      message: "Неуспешен вход. Проверете данните или опитайте по-късно.",
      email,
    };
  redirect("/admin");
}
export async function logout() {
  const client = await adminClient();
  await client.auth.signOut();
  redirect("/admin/login");
}
