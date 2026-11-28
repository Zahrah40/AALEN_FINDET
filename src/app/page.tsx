"use client";

import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { messages, type Locale } from "@/lib/i18n";

type Report = { id: string | number; title: string; description?: string; category: keyof typeof messages.en.categoryNames; kind: "lost" | "found"; place: string; date: string; score: number; color: string; x: number; y: number };
const reports: Report[] = [
  { id: 1, title: "Schwarzer Schlüsselbund", category: "keys", kind: "found", place: "Hochschule Aalen", date: "2026-11-26", score: 92, color: "#dfad50", x: 56, y: 27 },
  { id: 2, title: "Blaue Trinkflasche", category: "other", kind: "lost", place: "Stadtgarten", date: "2026-11-25", score: 76, color: "#6184bd", x: 35, y: 58 },
  { id: 3, title: "Grauer Rucksack", category: "bags", kind: "found", place: "Hauptbahnhof / ZOB", date: "2026-11-24", score: 68, color: "#75816b", x: 72, y: 66 },
  { id: 4, title: "Kopfhörer mit Etui", category: "electronics", kind: "found", place: "Mercatura", date: "2026-11-22", score: 54, color: "#9b83b5", x: 46, y: 43 },
  { id: 5, title: "Roter Wollschal", category: "clothing", kind: "lost", place: "Limes-Thermen", date: "2026-11-21", score: 41, color: "#c77c70", x: 23, y: 34 },
];

type ApiItem = { id: string; title: string; description: string; category: string; location: string; date: string; type: "lost" | "found"; imageUrl?: string | null };

const categoryFromApi = (category: string): keyof typeof messages.en.categoryNames => {
  const normalized = category.toLocaleLowerCase("de-DE");
  if (["electronics", "elektronik"].includes(normalized)) return "electronics";
  if (["key", "keys", "schlüssel"].includes(normalized)) return "keys";
  if (["clothing", "kleidung"].includes(normalized)) return "clothing";
  if (["bag", "bags", "tasche"].includes(normalized)) return "bags";
  return "other";
};

const coordinatesForPlace = (place: string) => {
  const normalized = place.toLocaleLowerCase("de-DE");
  if (normalized.includes("hochschule") || normalized.includes("university")) return { x: 56, y: 27 };
  if (normalized.includes("bahnhof") || normalized.includes("station") || normalized.includes("zob")) return { x: 72, y: 66 };
  if (normalized.includes("mercatura")) return { x: 46, y: 43 };
  if (normalized.includes("stadtgarten")) return { x: 35, y: 58 };
  if (normalized.includes("limes")) return { x: 23, y: 34 };
  return { x: 50, y: 50 };
};

const fromApiItem = (item: ApiItem): Report => {
  const coordinates = coordinatesForPlace(item.location);
  return {
    id: item.id,
    title: item.title,
    description: item.description,
    category: categoryFromApi(item.category),
    kind: item.type,
    place: item.location,
    date: item.date,
    score: 0,
    color: item.type === "found" ? "#6184bd" : "#c77c70",
    ...coordinates,
  };
};

export default function Home() {
  const [reportItems, setReportItems] = useState<Report[]>(reports);
  const [locale, setLocaleState] = useState<Locale>("en");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");
  const [category, setCategory] = useState("all");
  const [selected, setSelected] = useState<string | number>(1);
  const [reportKind, setReportKind] = useState<"lost" | "found" | null>(null);
  const [saved, setSaved] = useState(false);
  const [translationLanguage, setTranslationLanguage] = useState("en");
  const [translation, setTranslation] = useState<{ title: string; language: string; text: string } | null>(null);
  const [translationState, setTranslationState] = useState<"idle" | "loading" | "error">("idle");
  const [draftTitle, setDraftTitle] = useState("");
  const [draftNote, setDraftNote] = useState("");
  const [draftPlace, setDraftPlace] = useState("Hochschule Aalen");
  const [reportSaved, setReportSaved] = useState(false);
  const [reportError, setReportError] = useState("");
  const [reportsLoading, setReportsLoading] = useState(true);
  const t = messages[locale];
  useEffect(() => {
    let cancelled = false;
    fetch("/api/items", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Meldungen konnten nicht geladen werden.");
        return response.json();
      })
      .then((result: { success?: boolean; items?: ApiItem[] }) => {
        if (!result.success || !Array.isArray(result.items)) throw new Error("Ungültige Antwort vom Meldungsdienst.");
        if (!cancelled) {
          setReportItems(result.items.map(fromApiItem));
          setReportError("");
        }
      })
      .catch(() => {
        if (!cancelled) setReportError(locale === "de" ? "Meldungen konnten nicht vom Server geladen werden." : "Could not load reports from the server.");
      })
      .finally(() => { if (!cancelled) setReportsLoading(false); });
    return () => { cancelled = true; };
  }, [locale]);
  const setLocale = (value: Locale) => { setLocaleState(value); document.documentElement.lang = value; };
  const filtered = useMemo(() => reportItems.filter((item) => {
    const text = `${item.title} ${item.description ?? ""} ${item.place} ${messages[locale].categoryNames[item.category]}`.toLocaleLowerCase(locale);
    return (kind === "all" || item.kind === kind) && (category === "all" || item.category === category) && text.includes(query.toLocaleLowerCase(locale));
  }), [query, kind, category, locale, reportItems]);
  const current = filtered.find((item) => item.id === selected) ?? filtered[0];
  const date = (value: string) => new Intl.DateTimeFormat(locale === "de" ? "de-DE" : "en-GB", { day: "numeric", month: "short" }).format(new Date(`${value}T12:00:00`));
  const languageNames: Record<string, string> = { en: "English", de: "Deutsch", fr: "Français", es: "Español", it: "Italiano", tr: "Türkçe", ar: "العربية", uk: "Українська", pl: "Polski", ro: "Română" };
  const translateTitle = async (title: string, targetLanguage: string) => {
    if (translation?.title === title && translation.language === targetLanguage) { setTranslation(null); return; }
    setTranslationState("loading"); setTranslation(null);
    try {
      const response = await fetch("/api/translate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: title, targetLanguage }) });
      if (!response.ok) throw new Error("translation_unavailable");
      const result = await response.json();
      setTranslation({ title, language: targetLanguage, text: result.translation }); setTranslationState("idle");
    } catch { setTranslationState("error"); }
  };
  const translationLabel = locale === "de" ? "Übersetzen" : "See translation";
  const saveDraft = async () => {
    const title = draftTitle.trim();
    if (!reportKind || !title) return;
    try {
      setReportError("");
      setReportSaved(false);
      const response = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description: draftNote.trim() || title,
          category: "Miscellaneous",
          location: draftPlace,
          date: new Date().toISOString().slice(0, 10),
          type: reportKind,
        }),
      });
      const result: { success?: boolean; item?: ApiItem; message?: string } = await response.json();
      if (!response.ok || !result.success || !result.item) {
        throw new Error(result.message || "Meldung konnte nicht gespeichert werden.");
      }
      const next = fromApiItem(result.item);
      setReportItems((currentReports) => [...currentReports, next]);
      setSelected(next.id);
      setQuery("");
      setKind("all");
      setCategory("all");
      setDraftTitle("");
      setDraftNote("");
      setReportSaved(true);
      setReportKind(null);
    } catch (error) {
      setReportError(error instanceof Error ? error.message : (locale === "de" ? "Speichern fehlgeschlagen." : "Saving failed."));
    }
  };

  return <main className="app-shell">
    <header className="topbar">
      <a className="brand" href="#top" aria-label="AalenFindet home"><span className="brand-mark">a<span>·</span></span><span><strong>{t.brand}</strong><small>{t.eyebrow}</small></span></a>
      <nav className="top-actions" aria-label="Main actions"><button className="button button-quiet" onClick={() => setReportKind("lost")}>＋ {t.reportLost}</button><button className="button button-primary" onClick={() => setReportKind("found")}>＋ {t.reportFound}</button><div className="language-switch" aria-label="Language"><button aria-pressed={locale === "en"} onClick={() => setLocale("en")}>EN</button><span>/</span><button aria-pressed={locale === "de"} onClick={() => setLocale("de")}>DE</button></div></nav>
    </header>
    <section className="welcome" id="top"><div><span className="overline"><span className="live-dot" /> {t.eyebrow}</span><h1>{t.tagline}</h1></div><div className="welcome-note"><span className="note-icon">✳</span><span>{t.localHelp}</span></div></section>

    <section className="demo-banner" role="status"><span className="demo-dot"/><span><strong>{t.demo}</strong><span className="banner-copy">{t.demoText}</span></span><span className="demo-tag">{t.demoTag}</span></section>
    <div className="workspace">
      <section className="browse-panel" aria-label={t.search}>
        <div className="search-block"><label className="field-label" htmlFor="report-search">{t.search}</label><div className="search-input"><span aria-hidden="true">⌕</span><input id="report-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.searchPlaceholder}/>{query && <button aria-label={t.reset} onClick={() => setQuery("")}>×</button>}</div>
          <div className="filter-row" aria-label={t.all}><div className="segmented">{(["all", "lost", "found"] as const).map((value) => <button key={value} aria-pressed={kind === value} onClick={() => setKind(value)}>{t[value]}</button>)}</div><label className="sr-only" htmlFor="category-select">{t.category}</label><select id="category-select" value={category} onChange={(e) => setCategory(e.target.value)}><option value="all">{t.allCategories}</option>{Object.keys(t.categoryNames).map((key) => <option key={key} value={key}>{t.categoryNames[key as keyof typeof t.categoryNames]}</option>)}</select></div>
        </div>
        <div className="results-heading"><div><span className="field-label">{t.results}</span><h2>{filtered.length} <span>{t.nearbyCount}</span></h2></div><span className="radius-chip">⌖ {t.radius}</span></div>
        {reportsLoading ? <p role="status">{locale === "de" ? "Meldungen werden geladen …" : "Loading reports …"}</p> : filtered.length === 0 ? <div className="empty-state" role="status"><span className="empty-symbol">⌕</span><h3>{t.emptyTitle}</h3><p>{t.emptyBody}</p><button className="text-button" onClick={() => {setQuery("");setKind("all");setCategory("all");}}>{t.reset} ↗</button></div> : <div className="report-list" role="list" aria-label={t.results}>{filtered.map((item) => <button key={item.id} role="listitem" className={`report-row ${current?.id === item.id ? "is-selected" : ""}`} onClick={() => setSelected(item.id)} aria-pressed={current?.id === item.id}>
          <span className="item-thumb" style={{ "--item-color": item.color } as CSSProperties}><span>{item.category === "keys" ? "⌁" : item.category === "bags" ? "▱" : item.category === "electronics" ? "◉" : item.category === "clothing" ? "⌇" : "◌"}</span><i>{item.kind === "found" ? "＋" : "−"}</i></span><span className="report-copy"><span className="report-line"><strong>{item.title}</strong><span className={`type-pill ${item.kind}`}>{item.kind === "found" ? t.found : t.lost}</span></span><span className="report-place">⌖ {item.place}</span><span className="report-meta">{t.categoryNames[item.category]} <b>·</b> {date(item.date)}</span></span><span className="row-arrow">↗</span>
        </button>)}</div>}
        <div className="privacy-note"><span>◈</span><p>{t.privacy}</p></div>
      </section>

      <section className="map-panel" aria-label={t.map}><div className="map-topline"><div><span className="field-label">{t.map}</span><span className="map-subtitle">{t.city}</span></div><button className="map-expand" title={t.map}>⤢</button></div>
        <div className="map-canvas" role="region" aria-label={`${t.map}. ${t.mapHint}`}><div className="map-grid"/><svg className="roads" viewBox="0 0 700 520" preserveAspectRatio="none" aria-hidden="true"><path d="M-20 155 C115 130 185 225 320 194 S525 110 740 140"/><path d="M110 -20 C135 90 245 165 235 250 S155 405 185 540"/><path d="M-20 385 C130 325 260 425 385 330 S550 230 740 285"/><path d="M410 -20 C380 100 485 175 450 270 S415 410 520 540"/><path className="road-secondary" d="M20 275 C150 255 155 330 295 300 S510 370 670 338"/><path className="road-secondary" d="M290 -10 C330 100 285 180 350 255 S320 405 365 530"/></svg><div className="green-area park-one"/><div className="green-area park-two"/><div className="river"/><span className="map-label label-center">AALEN</span><span className="map-label label-uni">Hochschule Aalen</span><span className="map-label label-station">Hauptbahnhof</span><span className="map-label label-park">Stadtgarten</span>{filtered.map((item) => <button key={item.id} className={`map-marker ${item.id === current?.id ? "active" : ""}`} style={{ left: `${item.x}%`, top: `${item.y}%`, "--item-color": item.color } as CSSProperties} onClick={() => setSelected(item.id)} aria-label={`${item.title}, ${item.place}`} aria-pressed={item.id === current?.id}><span>{item.kind === "found" ? "+" : "−"}</span></button>)}<span className="map-attribution">© OpenStreetMap contributors</span></div>
        <div className="map-legend"><span><i className="legend-found">＋</i>{t.found}</span><span><i className="legend-lost">−</i>{t.lost}</span><span className="legend-hint">{t.mapHint}</span></div>
      </section>
    </div>

    {current && <section className="detail-grid"><article className="selected-card"><div className="detail-heading"><div><span className="field-label">{t.selected}</span><h2>{current.title}</h2><div className="title-translation-controls"><button className="text-button" onClick={() => translateTitle(current.title, translationLanguage)} disabled={translationState === "loading"}>{translationState === "loading" ? (locale === "de" ? "Übersetze …" : "Translating …") : translationLabel}</button><label className="sr-only" htmlFor="translation-language">{locale === "de" ? "Zielsprache" : "Target language"}</label><select id="translation-language" value={translationLanguage} disabled={translationState === "loading"} onChange={(event) => { const targetLanguage = event.target.value; setTranslationLanguage(targetLanguage); setTranslation(null); setTranslationState("idle"); void translateTitle(current.title, targetLanguage); }}>{Object.entries(languageNames).map(([code, name]) => <option key={code} value={code}>{name}</option>)}</select></div>{translation && translation.title === current.title && translation.language === translationLanguage && <p className="translated-title"><span>{locale === "de" ? "Übersetzung" : "Translation"} · {languageNames[translation.language]}:</span> {translation.text}</p>}{translationState === "error" && <p className="translation-error" role="status">{locale === "de" ? "Übersetzung derzeit nicht verfügbar. Prüfe OPENAI_API_KEY und starte den Server neu." : "Translation is unavailable. Check OPENAI_API_KEY and restart the server."}</p>}</div><span className={`type-pill ${current.kind}`}>{current.kind === "found" ? t.found : t.lost}</span></div><div className="detail-info"><span><small>{t.location}</small><strong>⌖ {current.place}</strong></span><span><small>{t.category}</small><strong>{t.categoryNames[current.category]}</strong></span><span><small>{t.date}</small><strong>{date(current.date)}</strong></span></div><div className="match-meter"><span><strong>{t.score}</strong><strong>{current.score}%</strong></span><div><i style={{ width: `${current.score}%` }}/></div><small>{t.scoreHint}</small></div><div className="locked-box"><div className="blurred-preview"><span>◈</span><b>{t.locked}</b></div><div className="verify-copy"><strong>▣ &nbsp;{t.verify}</strong><p>{t.verifyHint}</p><form onSubmit={(e) => {e.preventDefault();setSaved(true);}}><label className="sr-only" htmlFor="verification-answer">{t.answer}</label><input id="verification-answer" placeholder={t.answerPlaceholder}/><button className="button button-primary" type="submit">{t.submit} →</button></form>{saved && <small className="safe-feedback" role="status">{locale === "en" ? "Verification service is not connected yet. The item remains protected." : "Der Prüfdienst ist noch nicht verbunden. Der Gegenstand bleibt geschützt."}</small>}<small className="locked-note">{t.lockedHint}</small></div></div></article>
      <aside className="side-column"><div className="fund-card"><div className="fund-icon">⌂</div><span className="field-label">{t.fund}</span><h3>{t.fundName}</h3><p className="fund-address">{t.fundAddress}</p><p>{t.fundHint}</p><span className="fund-arrow">↗</span></div><div className="trust-card"><span>✳</span><p>{locale === "en" ? "Meet in a busy public place. Keep your home address and sensitive details private." : "Trefft euch an einem belebten öffentlichen Ort. Haltet Adresse und sensible Daten privat."}</p></div></aside></section>}

    {reportSaved && <p className="safe-feedback" role="status">{locale === "de" ? "Meldung wurde auf dem Server gespeichert." : "Report saved on the server."}</p>}
    {reportError && !reportKind && <p className="translation-error" role="alert">{reportError}</p>}
    {reportKind && <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setReportKind(null); }}><section className="report-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button className="modal-close" onClick={() => setReportKind(null)} aria-label={t.close}>×</button><span className="field-label">{reportKind === "found" ? t.reportFound : t.reportLost}</span><h2 id="modal-title">{t.reportTitle}</h2><p>{t.reportIntro}</p><label htmlFor="new-title">{t.itemName}</label><input id="new-title" value={draftTitle} onChange={(event) => setDraftTitle(event.target.value)} placeholder={locale === "en" ? "e.g. A set of keys" : "z. B. Ein Schlüsselbund"}/><label htmlFor="new-note">{t.note}</label><textarea id="new-note" rows={3} value={draftNote} onChange={(event) => setDraftNote(event.target.value)}/><label htmlFor="new-place">{t.location}</label><select id="new-place" value={draftPlace} onChange={(event) => setDraftPlace(event.target.value)}><option>Hochschule Aalen</option><option>Hauptbahnhof / ZOB</option><option>Mercatura</option><option>Stadtgarten</option><option>Limes-Thermen</option></select>{reportError && <p className="translation-error" role="alert">{reportError}</p>}<div className="modal-actions"><button className="button button-quiet" onClick={() => setReportKind(null)}>{t.close}</button><button className="button button-primary" disabled={!draftTitle.trim()} onClick={saveDraft}>{t.save} →</button></div><small>{locale === "de" ? "Wird in der gemeinsamen Serverdatei gespeichert." : "Saved to the shared server file."}</small></section></div>}
    <footer><span>© 2026 AalenFindet</span><span>{locale === "en" ? "Made for the Aalen community" : "Für die Gemeinschaft in Aalen"}</span><span>{t.fundName} · Marktplatz 30</span></footer>
  </main>;
}
