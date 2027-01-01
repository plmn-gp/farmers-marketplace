"use server";
import { revalidatePath } from "next/cache";
import { requireStaff } from "./auth";
import {
  CONTENT_KEY,
  validateContent,
  type SiteContent,
} from "../agri-data/site-content";
export type ContentState = {
  document: SiteContent;
  baseRevision: string | null;
  message: string;
  saved: boolean;
};
export async function saveContent(
  previous: ContentState,
  form: FormData,
): Promise<ContentState> {
  const { client } = await requireStaff("draft");
  let document = previous.document;
  try {
    const raw = form.get("document");
    if (typeof raw !== "string" || raw.length > 30000)
      throw new Error("Невалидно съдържание.");
    document = validateContent(JSON.parse(raw));
    const value = (name: string) => {
      const field = form.get(name);
      if (typeof field !== "string")
        throw new Error("Липсва поле във формуляра.");
      return field;
    };
    const section = value("section");
    if (section !== "themes" && section !== "content")
      throw new Error("Невалидна секция.");
    if (section === "themes") {
      const positions = document.themes.map((t) =>
        Number(value(`order:${t.slug}`)),
      );
      if (
        new Set(positions).size !== document.themes.length ||
        positions.some(
          (n) => !Number.isInteger(n) || n < 1 || n > document.themes.length,
        )
      )
        throw new Error("Всяка тема трябва да има различна позиция от 1 до 7.");
      document.themes = document.themes
        .map((t, i) => ({
          ...t,
          title: value(`title:${t.slug}`),
          description: value(`description:${t.slug}`),
          visible: form.get(`visible:${t.slug}`) === "on",
          order: positions[i],
        }))
        .sort((a, b) => a.order - b.order);
    } else {
      document = {
        ...document,
        headline: value("headline"),
        ctaLabel: value("ctaLabel"),
        themesHeading: value("themesHeading"),
        themesIntro: value("themesIntro"),
        featuredCrop: value("featuredCrop"),
        seoTitle: value("seoTitle"),
        seoDescription: value("seoDescription"),
      };
    }
    const validated = validateContent(document);
    const baseRevision = value("baseRevision") || null;
    if (baseRevision && !/^[0-9a-f-]{36}$/i.test(baseRevision))
      throw new Error("Невалидна ревизия.");
    const reason = value("reason").trim();
    if (!reason || reason.length > 2000)
      throw new Error("Добавете причина за промяната до 2000 знака.");
    const { data, error } = await client
      .from("atlas_revisions")
      .insert({
        dataset_key: CONTENT_KEY,
        payload: { document: validated, baseRevision },
        reason,
      })
      .select("id")
      .single<{ id: string }>();
    if (error)
      return {
        document,
        baseRevision,
        saved: false,
        message:
          error.code === "40001"
            ? "Друг редактор е записал промени. Отворете страницата отново, преди да запишете."
            : "Записът не е успешен. Проверете връзката и миграцията за чернови.",
      };
    revalidatePath("/admin/content");
    revalidatePath("/admin/themes");
    return {
      document: validated,
      baseRevision: data.id,
      saved: true,
      message: "Черновата е записана. Публичният сайт не е променен.",
    };
  } catch (error) {
    return {
      ...previous,
      document,
      saved: false,
      message: error instanceof Error ? error.message : "Невалидни данни.",
    };
  }
}
