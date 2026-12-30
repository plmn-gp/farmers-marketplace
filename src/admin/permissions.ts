export const roles = ["owner", "publisher", "editor", "viewer"] as const;
export type AdminRole = (typeof roles)[number];
export type Permission = "read" | "draft" | "publish" | "manage";
export function isRole(value: unknown): value is AdminRole {
  return typeof value === "string" && roles.includes(value as AdminRole);
}
export function can(role: AdminRole, permission: Permission) {
  return (
    permission === "read" ||
    role === "owner" ||
    (permission === "draft" && (role === "editor" || role === "publisher")) ||
    (permission === "publish" && role === "publisher")
  );
}
export const sections = [
  {
    slug: "",
    title: "Табло",
    description: "Публикувани данни и готовност на администрацията.",
  },
  {
    slug: "content",
    title: "Страници и съдържание",
    description: "Чернови за началната страница, текстовете и SEO полетата.",
  },
  {
    slug: "themes",
    title: "Теми",
    description: "Чернови за имена, описания, подредба и видимост на темите.",
  },
  {
    slug: "media",
    title: "Медия",
    description: "Библиотеката за изображения предстои в стъпка 3.",
  },
  {
    slug: "datasets",
    title: "Набори от данни",
    description: "Каталог на включените в тази версия данни.",
  },
  {
    slug: "sources",
    title: "Източници",
    description: "Оригинални публикации и проследими източници.",
  },
  {
    slug: "publishing",
    title: "Публикуване",
    description: "Версия и готовност за публикуване.",
  },
  {
    slug: "users",
    title: "Потребители и роли",
    description: "Управлението на екипа предстои в следващ етап.",
    permission: "manage",
  },
  {
    slug: "settings",
    title: "Настройки",
    description: "Настройките на сайта предстоят в стъпка 3.",
    permission: "manage",
  },
  {
    slug: "status",
    title: "Състояние на сайта",
    description: "Действителна конфигурация на административните услуги.",
  },
  {
    slug: "history",
    title: "История",
    description: "Последни записани административни действия.",
  },
  {
    slug: "agents",
    title: "AI агенти",
    description: "Достъпът за агенти е планиран като последна стъпка.",
    permission: "manage",
  },
] as const;
