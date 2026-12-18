import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import pages from "./page-metadata.json";
import "./index.css";
import "./pages/agora-activity.css";
import App from "./App.tsx";

// Existing public links encode routes after '#/'. Translate them before React
// starts and on later hash changes, keeping both outer and legacy query strings.
function migrateLegacyRoute() {
  const hash = window.location.hash;
  if (!hash.startsWith("#/") || hash.startsWith("#//")) return;
  const legacy = new URL(hash.slice(1), window.location.origin);
  const path = `${legacy.pathname.replace(/\/+$/, "")}/`;
  const page = pages.find((item) => item.path.toLowerCase() === path.toLowerCase()) ?? pages[0];
  const query = new URLSearchParams(window.location.search);
  legacy.searchParams.forEach((value, key) => query.append(key, value));
  const search = query.toString();
  window.history.replaceState(window.history.state, "", `${page.path}${search ? `?${search}` : ""}${legacy.hash}`);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

migrateLegacyRoute();
// Keep the prerendered wallet page in place while its interactive module loads.
if (window.location.pathname === "/") {
  const { search, hash } = window.location;
  window.history.replaceState(window.history.state, "", pages[0].path + search + hash);
}
window.addEventListener("hashchange", migrateLegacyRoute);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
