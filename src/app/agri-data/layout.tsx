import { Fira_Sans } from "next/font/google";

const fira = Fira_Sans({ subsets: ["latin", "cyrillic"], weight: ["400", "500", "700"], display: "swap" });

export default function AgriDataLayout({ children }: LayoutProps<"/agri-data">) {
  return (
    <div lang="bg" className={`${fira.className} min-h-dvh bg-white text-agri-ink`}>
      <header className="border-b-4 border-agri-green">
        <p className="mx-auto max-w-6xl px-4 py-3 text-xl font-bold text-agri-forest">Agri Data</p>
      </header>
      {children}
    </div>
  );
}
