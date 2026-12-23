import { Fira_Sans } from "next/font/google";
import Link from "next/link";

const fira = Fira_Sans({ subsets: ["latin", "cyrillic"], weight: ["400", "500", "700"], display: "swap" });

export default function AgriDataLayout({ children }: LayoutProps<"/agri-data">) {
  return (
    <div lang="bg" className={`${fira.className} min-h-dvh bg-white text-agri-ink`}>
      <header className="border-b-4 border-agri-green">
        <div className="mx-auto max-w-6xl px-4">
          <Link href="/agri-data" className="inline-flex min-h-12 items-center text-xl font-bold text-agri-forest focus-visible:outline-3 focus-visible:outline-agri-green">
            Agri Data
          </Link>
        </div>
      </header>
      {children}
    </div>
  );
}
