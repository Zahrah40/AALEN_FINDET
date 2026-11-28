"use client";

import { useState } from "react";

const text = {
  de: {
    title: "AalenFindet",
    subtitle: "Verlorene und gefundene Gegenstände in Aalen",
    search: "Suchen",
    reportLost: "Verloren melden",
    reportFound: "Gefunden melden",
  },
  en: {
    title: "AalenFindet",
    subtitle: "Lost and found items in Aalen",
    search: "Search",
    reportLost: "Report lost item",
    reportFound: "Report found item",
  },
};

export default function HomePage() {
  const [language, setLanguage] = useState<"de" | "en">("de");
  const words = text[language];

  return (
    <main>
      <label htmlFor="language">Language / Language: </label>
      <select
        id="language"
        value={language}
        onChange={(event) =>
          setLanguage(event.target.value as "de" | "en")
        }
      >
        <option value="de">Deutsch</option>
        <option value="en">English</option>
      </select>

      <h1>{words.title}</h1>
      <p>{words.subtitle}</p>
      <button>{words.search}</button>
      <button>{words.reportLost}</button>
      <button>{words.reportFound}</button>
    </main>
  );
}