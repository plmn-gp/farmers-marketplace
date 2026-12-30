"use client";
import { useActionState, useEffect, useState } from "react";
import { saveContent, type ContentState } from "./content-actions";
import vegetables from "../agri-data/data/vegetables-2025.json";
export function ContentForm({
  initial,
  section,
  editable,
}: {
  initial: ContentState;
  section: "content" | "themes";
  editable: boolean;
}) {
  const [state, action, pending] = useActionState(saveContent, initial);
  const [dirtyRevision, setDirtyRevision] = useState<string | null>(null);
  const dirty = dirtyRevision === (state.baseRevision || "initial");
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    const guardLogout = (event: SubmitEvent) => {
      if (
        (event.target as HTMLElement).hasAttribute("data-admin-logout") &&
        !window.confirm("Имате незаписани промени. Да изляза ли?")
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    document.addEventListener("submit", guardLogout, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("submit", guardLogout, true);
    };
  }, [dirty]);
  const doc = state.document;
  return (
    <form
      action={action}
      onChange={() => setDirtyRevision(state.baseRevision || "initial")}
      className="admin-content-form"
    >
      <input type="hidden" name="document" value={JSON.stringify(doc)} />
      <input
        type="hidden"
        name="baseRevision"
        value={state.baseRevision || ""}
      />
      <input type="hidden" name="section" value={section} />
      <p className="admin-note">
        Промените се записват като частни чернови. В тази стъпка не се
        публикуват.
      </p>
      <fieldset disabled={!editable || pending}>
        {section === "content" ? (
          <>
            <legend>Начална страница</legend>
            {(
              [
                ["headline", "Заглавие над картата", 100],
                ["ctaLabel", "Текст на бутона към данните", 100],
                ["themesHeading", "Заглавие на секцията с теми", 100],
                ["seoTitle", "SEO заглавие", 150],
                ["seoDescription", "SEO описание", 400],
              ] as const
            ).map(([name, label, max]) => (
              <label key={name}>
                {label}
                <input
                  name={name}
                  defaultValue={doc[name]}
                  maxLength={max}
                  required
                />
              </label>
            ))}
            <label>
              Въведение към темите
              <textarea
                name="themesIntro"
                defaultValue={doc.themesIntro}
                maxLength={1000}
                required
                rows={4}
              />
            </label>
            <label>
              Начална култура
              <select name="featuredCrop" defaultValue={doc.featuredCrop}>
                {vegetables.crops.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.crop}
                  </option>
                ))}
              </select>
            </label>
          </>
        ) : (
          <>
            <legend>Теми и подредба</legend>
            {doc.themes.map((t, i) => (
              <fieldset key={t.slug} className="admin-theme-fields">
                <legend>{t.title}</legend>
                <p className="admin-note">
                  /agri-data/{t.slug} · адресът се запазва
                </p>
                <label>
                  Име на тема
                  <input
                    name={`title:${t.slug}`}
                    defaultValue={t.title}
                    maxLength={100}
                    required
                  />
                </label>
                <label>
                  Описание
                  <textarea
                    name={`description:${t.slug}`}
                    defaultValue={t.description}
                    maxLength={400}
                    rows={2}
                    required
                  />
                </label>
                <label>
                  Позиция
                  <select name={`order:${t.slug}`} defaultValue={i + 1}>
                    {doc.themes.map((_, n) => (
                      <option key={n} value={n + 1}>
                        {n + 1}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="admin-checkbox">
                  <input
                    type="checkbox"
                    name={`visible:${t.slug}`}
                    defaultChecked={t.visible}
                  />
                  Показвай в навигацията
                </label>
              </fieldset>
            ))}
          </>
        )}
        <label>
          Причина за промяната
          <textarea name="reason" maxLength={2000} rows={2} required />
        </label>
        <button className="admin-primary" disabled={pending}>
          {pending ? "Записване…" : "Запази чернова"}
        </button>
      </fieldset>
      {!editable && <p>Вашата роля позволява само преглед.</p>}
      {state.message && (
        <p role={state.saved ? "status" : "alert"}>{state.message}</p>
      )}
      {state.baseRevision && (
        <a
          href={`/admin-preview/${state.baseRevision}`}
          target="_blank"
          rel="noreferrer"
          className="admin-preview-link"
        >
          Преглед на записаната версия ↗
        </a>
      )}
    </form>
  );
}
