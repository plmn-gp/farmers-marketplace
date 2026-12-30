"use client";
import Link from "next/link";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="admin-login">
      <h1>Администрацията не е достъпна</h1>
      <p>
        Не успяхме да проверим достъпа или да заредим данните. Публичният атлас
        остава достъпен.
      </p>
      <button className="admin-primary" onClick={reset}>
        Опитайте отново
      </button>
      <Link href="/agri-data">Към атласа</Link>
    </main>
  );
}
