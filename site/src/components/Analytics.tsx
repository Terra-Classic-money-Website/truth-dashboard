import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import "./analytics.css";

const measurementId = "G-0KQ7WKMCXS";
const choiceKey = "truth-analytics-consent";
type Choice = "accepted" | "rejected";
type GoogleWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };

function readChoice(): Choice | null {
  try {
    const value = localStorage.getItem(choiceKey);
    return value === "accepted" || value === "rejected" ? value : null;
  } catch { return null; }
}

function clearAnalyticsCookies() {
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.trim().split("=")[0];
    if (!/^_ga(?:_|$)/.test(name)) continue;
    for (const domain of ["", `; domain=${location.hostname}`]) {
      document.cookie = `${name}=; max-age=0; path=/${domain}; SameSite=Lax`;
    }
  }
}

export default function Analytics({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [choice, setChoice] = useState<Choice | null>(readChoice);
  const location = useLocation();
  const previous = useRef<string | null>(null);
  const initialized = useRef(false);

  useEffect(() => {
    if (choice !== "accepted") return;
    const google = window as GoogleWindow;
    if (!initialized.current) {
      google.dataLayer = google.dataLayer || [];
      // Google tag expects the arguments object, not an array of arguments.
      google.gtag = function () {
        // eslint-disable-next-line prefer-rest-params
        google.dataLayer?.push(arguments);
      };
      google.gtag("consent", "default", {
        analytics_storage: "granted", ad_storage: "denied",
        ad_user_data: "denied", ad_personalization: "denied",
      });
      google.gtag("js", new Date());
      google.gtag("config", measurementId, {
        send_page_view: false, allow_google_signals: false, cookie_domain: window.location.hostname,
      });
      const script = document.createElement("script");
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
      document.head.appendChild(script);
      initialized.current = true;
    }
    const path = location.pathname === "/" ? "/active-wallets/" : `${location.pathname.replace(/\/+$/, "")}/`;
    const pageLocation = `${window.location.origin}${path}`;
    if (previous.current === pageLocation) return;
    google.gtag?.("event", "page_view", {
      page_location: pageLocation,
      page_referrer: previous.current || document.referrer.split("?")[0].split("#")[0],
      page_title: document.title,
    });
    previous.current = pageLocation;
  }, [choice, location.pathname]);

  function choose(next: Choice) {
    try { localStorage.setItem(choiceKey, next); } catch { /* Choice applies for this visit. */ }
    if (next === "rejected" && initialized.current) {
      (window as GoogleWindow).gtag?.("consent", "update", { analytics_storage: "denied" });
      clearAnalyticsCookies();
      window.location.reload();
      return;
    }
    setChoice(next);
    onClose();
  }

  if (choice !== null && !open) return null;
  return (
    <section className="analytics-consent" aria-labelledby="analytics-consent-title" role="region">
      <h2 id="analytics-consent-title">Analytics cookies</h2>
      <p>With your permission, we use Google Analytics cookies to understand visits and how people use the dashboard. Google receives usage data. You can change your choice in the menu at any time.</p>
      <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noreferrer">How Google uses data</a>
      <div className="analytics-consent__actions">
        <button type="button" onClick={() => choose("rejected")}>Reject analytics</button>
        <button type="button" onClick={() => choose("accepted")}>Accept analytics</button>
      </div>
    </section>
  );
}
