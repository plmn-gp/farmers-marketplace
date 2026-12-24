import { Fira_Sans } from "next/font/google";
import Link from "next/link";

const fira = Fira_Sans({ subsets: ["latin", "cyrillic"], weight: ["400", "500", "700"], display: "swap" });

const link = "inline-flex min-h-12 items-center focus-visible:outline-3 focus-visible:outline-white";

export default function AgriDataLayout({ children }: LayoutProps<"/agri-data">) {
  return (
    <div lang="bg" className={`${fira.className} min-h-dvh bg-white text-agri-ink`}>
      <header className="bg-agri-forest text-white">
        <nav aria-label="Основна" className="mx-auto flex max-w-6xl items-center justify-between px-4 pt-1.5">
          <Link href="/agri-data" className={`${link} text-2xl font-bold`}>Agri Data</Link>
          <Link href="/agri-data#temi" className={`${link} text-lg underline-offset-4 hover:underline`}>Всички теми</Link>
        </nav>
      </header>
      {children}
    </div>
  );
}
