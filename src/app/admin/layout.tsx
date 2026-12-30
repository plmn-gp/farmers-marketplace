import type { Metadata } from "next";
import { Suspense } from "react";
import "./admin.css";
export const instant = false;
export const metadata: Metadata = {
  title: "Администрация · Agri Data",
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div lang="bg" className="atlas-admin">
      <Suspense
        fallback={
          <p className="admin-loading" role="status">
            Зареждане на администрацията…
          </p>
        }
      >
        {children}
      </Suspense>
    </div>
  );
}
