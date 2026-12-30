import published from "./data/site-content.json" with { type: "json" };
import vegetables from "./data/vegetables-2025.json" with { type: "json" };
export type SiteContent = typeof published;
export const publishedContent = published;
export const CONTENT_KEY = "site-content";
export function validateContent(value: unknown): SiteContent {
  if (!value || typeof value !== "object")
    throw new Error("Невалидно съдържание.");
  const data = value as Record<string, unknown>;
  function text(value: unknown, limit: number, label: string) {
    if (typeof value !== "string" || !value.trim() || value.length > limit)
      throw new Error(`${label}: въведете текст до ${limit} знака.`);
    return value.trim();
  }
  if (
    typeof data.featuredCrop !== "string" ||
    !vegetables.crops.some((c) => c.id === data.featuredCrop)
  )
    throw new Error("Изберете поддържана култура.");
  if (
    !Array.isArray(data.themes) ||
    data.themes.length !== published.themes.length
  )
    throw new Error("Запазете всички съществуващи теми.");
  const seen = new Set<string>();
  const themes = data.themes.map((item: unknown) => {
    if (!item || typeof item !== "object") throw new Error("Невалидна тема.");
    const theme = item as Record<string, unknown>;
    if (
      typeof theme.slug !== "string" ||
      !published.themes.some((t) => t.slug === theme.slug) ||
      seen.has(theme.slug)
    )
      throw new Error("Темите трябва да имат уникални съществуващи адреси.");
    seen.add(theme.slug);
    if (typeof theme.visible !== "boolean")
      throw new Error("Посочете видимост за темата.");
    return {
      slug: theme.slug,
      title: text(theme.title, 100, "Име на тема"),
      description: text(theme.description, 400, "Описание на тема"),
      visible: theme.visible,
    };
  });
  if (!themes.some((t) => t.visible))
    throw new Error("Оставете поне една видима тема.");
  return {
    headline: text(data.headline, 100, "Заглавие"),
    ctaLabel: text(data.ctaLabel, 100, "Текст на бутона"),
    themesHeading: text(data.themesHeading, 100, "Заглавие на темите"),
    themesIntro: text(data.themesIntro, 1000, "Въведение"),
    featuredCrop: data.featuredCrop,
    seoTitle: text(data.seoTitle, 150, "SEO заглавие"),
    seoDescription: text(data.seoDescription, 400, "SEO описание"),
    themes,
  };
}
