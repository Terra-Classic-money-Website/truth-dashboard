import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import pages from "../page-metadata.json";

export default function PageMetadata() {
  const { pathname } = useLocation();
  const path = pathname === "/" ? pages[0].path : `${pathname.replace(/\/+$/, "")}/`;
  const page = pages.find((item) => item.path.toLowerCase() === path.toLowerCase()) ?? pages[0];

  useLayoutEffect(() => {
    const url = `https://truth.terra-classic.money${page.path}`;
    document.title = page.title;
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
  }, [page]);

  return null;
}
