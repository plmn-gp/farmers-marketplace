import Link from "next/link";
import { connection } from "next/server";
import { adminConfig } from "@/admin/config";
import { LoginForm } from "./form";
export const instant = false;
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  await connection();
  const { reason } = await searchParams;
  return (
    <main className="admin-login">
      <Link href="/agri-data" className="admin-brand">
        Agri Data
      </Link>
      <p className="admin-eyebrow">Контролен панел</p>
      <h1>Вход за екипа</h1>
      <p>Управление на съдържанието и официалните данни.</p>
      {reason === "access" && (
        <p role="alert">
          Профилът няма активен административен достъп. Свържете се със
          собственика.
        </p>
      )}
      {adminConfig() ? (
        <LoginForm />
      ) : (
        <div className="admin-notice">
          <h2>Очаква се настройка</h2>
          <p>
            Свържете отделния Supabase проект и създайте първия собственик
            според docs/admin/SETUP.md. Входът ще бъде достъпен след
            настройката.
          </p>
        </div>
      )}
      <Link href="/agri-data">Към публичния атлас →</Link>
    </main>
  );
}
