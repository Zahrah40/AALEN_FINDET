"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";

export type MapReport = {
  id: string | number;
  title: string;
  place: string;
  kind: "lost" | "found";
  color: string;
  x: number;
  y: number;
};

type AalenMapProps = {
  title: string;
  city: string;
  hint: string;
  foundLabel: string;
  lostLabel: string;
  expandLabel: string;
  closeLabel: string;
  items: MapReport[];
  selectedId?: string | number;
  onSelect: (id: string | number) => void;
};

export default function AalenMap({ title, city, hint, foundLabel, lostLabel, expandLabel, closeLabel, items, selectedId, onSelect }: AalenMapProps) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      document.body.style.overflow = "";
    };
  }, [expanded]);

  return <section className={`map-panel${expanded ? " map-panel-expanded" : ""}`} aria-label={title}>
    <div className="map-topline">
      <div><span className="field-label">{title}</span><span className="map-subtitle">{city}</span></div>
      <button className="map-expand" type="button" onClick={() => setExpanded((value) => !value)} aria-label={expanded ? closeLabel : expandLabel} aria-expanded={expanded}>
        {expanded ? "×" : "⤢"}
      </button>
    </div>
    <div className="map-canvas" role="region" aria-label={`${title}. ${hint}`}>
      <div className="map-grid"/><svg className="roads" viewBox="0 0 700 520" preserveAspectRatio="none" aria-hidden="true"><path d="M-20 155 C115 130 185 225 320 194 S525 110 740 140"/><path d="M110 -20 C135 90 245 165 235 250 S155 405 185 540"/><path d="M-20 385 C130 325 260 425 385 330 S550 230 740 285"/><path d="M410 -20 C380 100 485 175 450 270 S415 410 520 540"/><path className="road-secondary" d="M20 275 C150 255 155 330 295 300 S510 370 670 338"/><path className="road-secondary" d="M290 -10 C330 100 285 180 350 255 S320 405 365 530"/></svg>
      <div className="green-area park-one"/><div className="green-area park-two"/><div className="river"/><span className="map-label label-center">AALEN</span><span className="map-label label-uni">Hochschule Aalen</span><span className="map-label label-station">Hauptbahnhof</span><span className="map-label label-park">Stadtgarten</span>
      {items.map((item) => <button key={item.id} className={`map-marker ${item.id === selectedId ? "active" : ""}`} style={{ left: `${item.x}%`, top: `${item.y}%`, "--item-color": item.color } as CSSProperties} onClick={() => onSelect(item.id)} aria-label={`${item.title}, ${item.place}`} aria-pressed={item.id === selectedId}><span>{item.kind === "found" ? "+" : "−"}</span></button>)}
      <span className="map-attribution">© OpenStreetMap contributors</span>
    </div>
    <div className="map-legend"><span><i className="legend-found">＋</i>{foundLabel}</span><span><i className="legend-lost">−</i>{lostLabel}</span><span className="legend-hint">{hint}</span></div>
  </section>;
}
