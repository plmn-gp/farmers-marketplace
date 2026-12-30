import Link from "next/link";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { adminConfig } from "./config";
import { requireStaff } from "./auth";
import { can, sections, type AdminRole } from "./permissions";
import { catalogue, sources } from "./catalogue";
import { themes } from "../agri-data/themes";
import { logout } from "../app/admin/login/actions";

const roleNames = {
  owner: "Собственик",
  publisher: "Публикуващ",
  editor: "Редактор",
  viewer: "Наблюдател",
};
export function AdminFrame({
  slug,
  role,
  email,
  children,
}: {
  slug: string;
  role: AdminRole;
  email: string;
  children: React.ReactNode;
}) {
  const nav = (
    <nav aria-label="Администрация">
      {sections
        .filter((s) => !("permission" in s) || can(role, s.permission))
        .map((s) => (
          <Link
            key={s.slug}
            href={`/admin${s.slug ? "/" + s.slug : ""}`}
            aria-current={slug === s.slug ? "page" : undefined}
          >
            {s.title}
          </Link>
        ))}
    </nav>
  );
  return (
    <div className="admin-shell">
      <a className="admin-skip" href="#admin-main">
        Към съдържанието
      </a>
      <aside className="admin-sidebar">
        <Link className="admin-brand" href="/admin">
          Agri Data<span>Контролен панел</span>
        </Link>
        {nav}
        <p className="admin-sidebar-note">
          Официални данни.
          <br />
          Проследими промени.
        </p>
      </aside>
      <div className="admin-workspace">
        <header className="admin-topbar">
          <span>
            {roleNames[role]}
            <small>{email}</small>
          </span>
          <div>
            <Link href="/agri-data" target="_blank">
              Отвори сайта ↗
            </Link>
            <form action={logout}>
              <button>Изход</button>
            </form>
          </div>
        </header>
        <details className="admin-mobile-nav">
          <summary>Меню на администрацията</summary>
          {nav}
        </details>
        <main id="admin-main" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
function DatasetTable({ query }: { query: string }) {
  const filtered = catalogue.filter(({ dataset }) =>
    `${dataset.sector} ${dataset.year} ${dataset.geoLevel}`
      .toLocaleLowerCase("bg")
      .includes(query.toLocaleLowerCase("bg")),
  );
  return (
    <>
      <form className="admin-search" method="get">
        <label htmlFor="catalogue-search">
          Търси тема, година или география
        </label>
        <div>
          <input id="catalogue-search" name="q" defaultValue={query} />
          <button>Търси</button>
        </div>
      </form>
      <p>{filtered.length} набора · каталог само за преглед</p>
      <div
        className="admin-table-wrap"
        tabIndex={0}
        role="region"
        aria-label="Каталог на данните"
      >
        <table>
          <caption className="sr-only">
            Включени в тази версия набори от данни
          </caption>
          <thead>
            <tr>
              <th>Тема</th>
              <th>Година</th>
              <th>География</th>
              <th>Показатели</th>
              <th>Източник</th>
              <th>Статус на данните</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(({ id, theme, dataset: d }) => (
              <tr key={id}>
                <th>
                  <Link href={`/agri-data/${theme.slug}?godina=${d.year}&nivo=${encodeURIComponent(d.geoLevel)}`}>
                    {d.sector}
                  </Link>
                </th>
                <td>{d.year}</td>
                <td>
                  {d.geoLevel}
                  <small>{d.boundaryVersion}</small>
                </td>
                <td>
                  {d.indicators.map((i) => `${i.name} (${i.unit})`).join(", ")}
                </td>
                <td>
                  <a href={d.source.url} target="_blank" rel="noreferrer">
                    {d.source.name} ↗
                  </a>
                </td>
                <td>
                  {
                    {
                      final: "Окончателни",
                      preliminary: "Предварителни",
                      unstated: "Неуточнени",
                    }[d.status]
                  }
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!filtered.length && (
        <p role="status">Няма съвпадащи набори. Променете търсенето.</p>
      )}
    </>
  );
}
export async function AdminScreen({
  slug,
  searchParams,
}: {
  slug: string;
  searchParams: Promise<{ q?: string; denied?: string }>;
}) {
  await connection();
  const section = sections.find((s) => s.slug === slug);
  if (!section) notFound();
  if (!adminConfig()) redirect("/admin/login");
  const { client, user, role } = await requireStaff(
    "permission" in section ? section.permission : "read",
  );
  const params = await searchParams;
  let content: React.ReactNode;
  if (slug === "datasets")
    content = <DatasetTable query={(params.q || "").slice(0, 200)} />;
  else if (slug === "sources")
    content = (
      <div className="admin-source-list">
        {sources.map((s) => (
          <article key={s.file}>
            <h2>
              <a href={s.url} target="_blank" rel="noreferrer">
                {s.name} ↗
              </a>
            </h2>
            <p>
              Публикуван на {s.publishedAt} · Импортиран на {s.importedAt}
            </p>
            <small>{s.file}</small>
          </article>
        ))}
      </div>
    );
  else if (slug === "themes")
    content = (
      <div className="admin-source-list">
        {themes.map((t) => (
          <article key={t.slug}>
            <h2>
              <Link href={`/agri-data/${t.slug}`}>{t.title} ↗</Link>
            </h2>
            <p>{t.description}</p>
            <small>
              {catalogue.filter((c) => c.theme.slug === t.slug).length} набора
            </small>
          </article>
        ))}
      </div>
    );
  else if (slug === "history") {
    const { data, error } = await client
      .from("atlas_audit")
      .select("id,action,created_at,target_id")
      .order("created_at", { ascending: false })
      .limit(30);
    if (error) throw new Error("Audit unavailable");
    content = data.length ? (
      <ul className="admin-activity">
        {data.map((row) => (
          <li key={row.id}>
            <strong>{row.action}</strong>
            <span>{row.target_id}</span>
            <time>{row.created_at}</time>
          </li>
        ))}
      </ul>
    ) : (
      <div className="admin-notice">
        <h2>Все още няма записани действия</h2>
        <p>
          Тук ще се показва действителната история на редакциите и
          публикуванията.
        </p>
      </div>
    );
  } else if (slug === "" || slug === "status" || slug === "publishing") {
    const { count, error } = await client
      .from("atlas_revisions")
      .select("id", { count: "exact", head: true });
    if (error) throw new Error("Draft storage unavailable");
    content = (
      <>
        <div className="admin-metrics">
          <div>
            <strong>{catalogue.length}</strong>
            <span>Набори в тази версия</span>
          </div>
          <div>
            <strong>{themes.length}</strong>
            <span>Теми</span>
          </div>
          <div>
            <strong>{sources.length}</strong>
            <span>Оригинални източници</span>
          </div>
          <div>
            <strong>{count ?? 0}</strong>
            <span>Частни ревизии</span>
          </div>
        </div>
        <section className="admin-panel">
          <h2>Работа с атласа</h2>
          <div className="admin-shortcuts">
            <Link href="/admin/datasets">Преглед на данните →</Link>
            <Link href="/admin/sources">Проверка на източниците →</Link>
            <Link href="/agri-data">Преглед на публичния сайт ↗</Link>
          </div>
        </section>
        <section className="admin-panel">
          <h2>Готовност на системата</h2>
          <dl className="admin-status">
            <div>
              <dt>Вход и достъп</dt>
              <dd>Проверени · {roleNames[role]}</dd>
            </div>
            <div>
              <dt>Частно хранилище</dt>
              <dd>Свързано</dd>
            </div>
            <div>
              <dt>Идентификатор на версията</dt>
              <dd>
                {process.env.ATLAS_RELEASE_ID || "Не е зададен за тази среда"}
              </dd>
            </div>
            <div>
              <dt>Автоматично публикуване</dt>
              <dd>Предстои свързване и проверка</dd>
            </div>
            <div>
              <dt>Редактиране на съдържание</dt>
              <dd>Следващ етап</dd>
            </div>
          </dl>
        </section>
        <p className="admin-note">
          Показани са включените в текущата версия данни. Няма активни действия
          за публикуване.
        </p>
      </>
    );
  } else
    content = (
      <section className="admin-notice">
        <p className="admin-eyebrow">Планирана функционалност</p>
        <h2>{section.title}</h2>
        <p>{section.description}</p>
        <p>
          Навигацията е подготвена. Управлението в тази секция ще бъде добавено
          в съответната следваща стъпка.
        </p>
        <Link href="/admin">Към таблото →</Link>
      </section>
    );
  return (
    <AdminFrame slug={slug} role={role} email={user.email || ""}>
      <p className="admin-eyebrow">Администрация / {section.title}</p>
      <h1>{section.title}</h1>
      <p className="admin-intro">{section.description}</p>
      {params.denied && (
        <p role="alert" className="admin-notice">
          Нямате право за тази административна операция.
        </p>
      )}
      {content}
    </AdminFrame>
  );
}
