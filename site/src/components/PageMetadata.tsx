import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import useDataset from "../hooks/useDataset";
import pages from "../page-metadata.json";

export default function PageMetadata() {
  const entry = useDataset();
  const { pathname } = useLocation();
  const path = pathname === "/" ? pages[0].path : `${pathname.replace(/\/+$/, "")}/`;
  const page = pages.find((item) => item.path.toLowerCase() === path.toLowerCase()) ?? pages[0];

  useLayoutEffect(() => {
    const url = `https://truth.terra-classic.money${page.path}`;
    document.title = page.title;
    const schema = document.getElementById("dataset-schema") ?? document.createElement("script");
    schema.id = "dataset-schema";
    schema.setAttribute("type", "application/ld+json");
    schema.textContent = JSON.stringify(entry.schema).replaceAll("<", "\\u003c");
    if (!schema.isConnected) document.head.append(schema);
    const alternate = document.querySelector<HTMLLinkElement>('link[type="application/json"]') ?? document.createElement("link");
    alternate.rel = "alternate";
    alternate.type = "application/json";
    alternate.href = entry.file;
    if (!alternate.isConnected) document.head.append(alternate);
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", url);
    for (const [selector, value] of [
      ['meta[name="description"]', page.description],
      ['meta[property="og:title"]', page.title],
      ['meta[property="og:description"]', page.description],
      ['meta[property="og:url"]', url],
      ['meta[name="twitter:title"]', page.title],
      ['meta[name="twitter:description"]', page.description],
    ]) {
      document.querySelector(selector)?.setAttribute("content", value);
    }
  }, [page, entry]);

  return null;
}
