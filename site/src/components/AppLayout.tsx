import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import terraClassicSign from "../img/terra-classic-sign.svg";

type NavItem = {
  label: string;
  to: string;
};

const healthLinks: NavItem[] = [
  { label: "Active On-Chain Wallets", to: "/active-wallets/" },
  { label: "Trading Volume (CoinGecko)", to: "/volume/" },
  { label: "Trading Volume (DEX / On-Chain)", to: "/dex-volume/" },
  { label: "CMC Most Viewed rank", to: "/cmc-most-viewed-rank/" },
  { label: "Staking APR (Validator Info)", to: "/staking-apr/" },
  { label: "CMC Ranking", to: "/cmc-ranking/" },
];

const managementLinks: NavItem[] = [
  { label: "Expenditures and investments", to: "/community-pool/" },
];

const governanceLinks: NavItem[] = [
  { label: "Participation", to: "/governance/participation/" },
  { label: "Validators", to: "/governance/validators/" },
  { label: "Proposals", to: "/governance/proposals/" },
  { label: "Validator activity on Agora", to: "/governance/agora/" },
];

const navLinkClasses = ({ isActive }: { isActive: boolean }) =>
  [
    "flex items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition",
    isActive
      ? "bg-slate-800 text-white shadow-sm"
      : "text-slate-300 hover:bg-slate-800/60 hover:text-white",
  ].join(" ");

function NavLinks({
  links,
  onNavigate,
}: {
  links: NavItem[];
  onNavigate?: () => void;
}) {
  return (
    <div className="space-y-1">
      {links.map((link) => (
        <NavLink
          end
          key={link.to}
          to={link.to}
          className={navLinkClasses}
          onClick={onNavigate}
        >
          <span>{link.label}</span>
        </NavLink>
      ))}
    </div>
  );
}

export default function AppLayout({ onPrivacy }: { onPrivacy: () => void }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!drawerOpen) return;
    const panel = drawer.current!;
    const opener = trigger.current;
    const desktop = window.matchMedia("(min-width: 768px)");
    const close = () => setDrawerOpen(false);
    panel.showModal();
    panel.querySelector<HTMLButtonElement>('[aria-label="Close menu"]')?.focus();
    desktop.addEventListener("change", close);
    return () => {
      desktop.removeEventListener("change", close);
      panel.close();
      opener?.focus({ preventScroll: true });
    };
  }, [drawerOpen]);
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    if (typeof window === "undefined") {
      return "dark";
    }
    const stored = window.localStorage.getItem("theme");
    if (stored === "light" || stored === "dark") {
      return stored;
    }
    return "dark";
  });
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "light") {
      root.classList.add("theme-light");
      root.dataset.theme = "light";
    } else {
      root.classList.remove("theme-light");
      root.dataset.theme = "dark";
    }
    window.localStorage.setItem("theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((current) => (current === "dark" ? "light" : "dark"));
  };

  return (
    <div className="min-h-screen text-slate-100 md:flex">
      <aside className="hidden md:flex md:w-72 md:shrink-0 md:flex-col md:sticky md:top-0 md:h-screen md:border-r md:border-slate-800 md:bg-slate-950/75 md:backdrop-blur">
        <div className="px-6 py-6 border-b border-slate-800">
          <div className="flex items-center justify-between">
            <Link
              to="/active-wallets/"
              className="flex items-center gap-2 text-xs uppercase tracking-widest text-slate-500"
            >
              <img
                src={terraClassicSign}
                alt=""
                className="h-4 w-4 opacity-70"
              />
              <span>TERRA CLASSIC</span>
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "dark"
                  ? "Switch to light mode"
                  : "Switch to dark mode"
              }
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-800 bg-slate-900/70 text-slate-200 transition hover:bg-slate-800/60"
            >
              {theme === "dark" ? (
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M12 4V2M12 22V20M4 12H2M22 12H20M5.6 5.6L4.2 4.2M19.8 19.8L18.4 18.4M5.6 18.4L4.2 19.8M19.8 4.2L18.4 5.6"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                  <circle
                    cx="12"
                    cy="12"
                    r="4.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                </svg>
              ) : (
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M20.4 14.7A8.5 8.5 0 0 1 9.3 3.6a.8.8 0 0 0-.9-.9A9.5 9.5 0 1 0 21.3 15.6a.8.8 0 0 0-.9-.9z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>
          </div>
          <p className="mt-2 text-lg font-semibold text-white">
            <Link
              to="/active-wallets/"
              className="text-white hover:text-white"
            >
              Truth Dashboard
            </Link>
          </p>
          <p className="mt-2 text-sm text-slate-400">
            Data collected during the research and writing of Terra Classic Four
            Years After: State of the Chain Report (2022–2026)
          </p>
        </div>
        <nav className="flex-1 overflow-y-auto px-4 py-6">
          <div className="text-xs uppercase tracking-widest text-slate-500">
            Health
          </div>
          <div className="mt-3">
            <NavLinks links={healthLinks} />
          </div>
          <div className="mt-8 text-xs uppercase tracking-widest text-slate-500">
            Management
          </div>
          <div className="mt-3">
            <NavLinks links={managementLinks} />
          </div>
          <div className="mt-8 text-xs uppercase tracking-widest text-slate-500">
            Governance
          </div>
          <div className="mt-3">
            <NavLinks links={governanceLinks} />
          </div>
          <div className="mt-8">
            <a
              href="https://www.terra-classic.money"
              className="block rounded-md px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800/60 hover:text-white"
            >
              Back to Terra-classic.money
            </a>
          </div>
        </nav>
        <div className="px-6 py-5 border-t border-slate-800 text-xs text-slate-500 space-y-3">
          <button type="button" onClick={onPrivacy} className="underline underline-offset-2">Analytics settings</button>
          <p>
            All rights reserved @ Terra-Classic.money 2026 - Designed and
            developed by{" "}
            <a
              href="https://dawidskinder.pl"
              className="underline underline-offset-2"
            >
              DawidSkinder.pl
            </a>
          </p>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <div className="mobile-header md:hidden sticky top-0 z-40 border-b border-slate-800 bg-slate-950/85 backdrop-blur">
          <div className="flex items-center justify-between px-4 py-3">
            <Link to="/active-wallets/" className="flex items-center gap-3">
              <img
                src={terraClassicSign}
                alt=""
                className="h-4 w-4 opacity-70"
              />
              <div>
                <p className="text-xs uppercase tracking-widest text-slate-500">
                  TERRA CLASSIC
                </p>
                <p className="text-sm font-semibold text-white">
                  Truth Dashboard
                </p>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              ref={trigger}
              aria-expanded={drawerOpen}
              aria-controls="mobile-menu"
              aria-label="Open menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-800 bg-slate-900/70 text-slate-200"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M4 6H20M4 12H20M4 18H20"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </div>

        <main id="dashboard" className="flex-1">
          <div className="w-full min-h-full px-4 py-8 md:px-8 lg:px-10">
            <Outlet />
          </div>
        </main>
      </div>

      <dialog
        ref={drawer}
        id="mobile-menu"
        aria-label="Dashboard navigation"
        inert={!drawerOpen}
        onCancel={() => setDrawerOpen(false)}
        className="fixed inset-0 md:hidden"
      >
        <div
          className={`absolute inset-0 bg-black/60 transition-opacity ${
            drawerOpen ? "opacity-100" : "opacity-0"
          }`}
          onClick={() => setDrawerOpen(false)}
        />
        <div
          className={`absolute right-0 top-0 flex h-full w-72 flex-col border-l border-slate-800 bg-slate-950/95 shadow-2xl backdrop-blur transition-transform ${
            drawerOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
            <div className="flex items-center gap-3">
              <Link
                to="/active-wallets/"
                className="flex items-center gap-3"
                onClick={() => setDrawerOpen(false)}
              >
                <img
                  src={terraClassicSign}
                  alt=""
                  className="h-4 w-4 opacity-70"
                />
                <div>
                  <p className="text-xs uppercase tracking-widest text-slate-500">
                    TERRA CLASSIC
                  </p>
                  <p className="text-sm font-semibold text-white">
                    Truth Dashboard
                  </p>
                </div>
              </Link>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  theme === "dark"
                    ? "Switch to light mode"
                    : "Switch to dark mode"
                }
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-800 bg-slate-900/70 text-slate-200 transition hover:bg-slate-800/60"
              >
                {theme === "dark" ? (
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M12 4V2M12 22V20M4 12H2M22 12H20M5.6 5.6L4.2 4.2M19.8 19.8L18.4 18.4M5.6 18.4L4.2 19.8M19.8 4.2L18.4 5.6"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <circle
                      cx="12"
                      cy="12"
                      r="4.5"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                  </svg>
                ) : (
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M20.4 14.7A8.5 8.5 0 0 1 9.3 3.6a.8.8 0 0 0-.9-.9A9.5 9.5 0 1 0 21.3 15.6a.8.8 0 0 0-.9-.9z"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-800 text-slate-300"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M6 6L18 18M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
          <div className="border-b border-slate-800 px-5 py-4 text-2xs text-slate-400">
            Data collected during the research and writing of Terra Classic Four
            Years After: State of the Chain Report (2022–2026)
          </div>
          <nav className="flex-1 px-4 py-6">
            <div className="text-xs uppercase tracking-widest text-slate-500">
              Health
            </div>
            <div className="mt-3">
            <NavLinks
              links={healthLinks}
              onNavigate={() => setDrawerOpen(false)}
            />
            </div>
            <div className="mt-8 text-xs uppercase tracking-widest text-slate-500">
              Management
            </div>
            <div className="mt-3">
              <NavLinks
                links={managementLinks}
                onNavigate={() => setDrawerOpen(false)}
              />
            </div>
            <div className="mt-8 text-xs uppercase tracking-widest text-slate-500">
              Governance
            </div>
            <div className="mt-3">
              <NavLinks
                links={governanceLinks}
                onNavigate={() => setDrawerOpen(false)}
              />
            </div>
            <div className="mt-8">
              <a
                href="https://www.terra-classic.money"
                className="block rounded-md px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800/60 hover:text-white"
              >
                Back to Terra-classic.money
              </a>
            </div>
          </nav>
          <div className="border-t border-slate-800 px-5 py-4 text-2xs text-slate-500">
            <button type="button" onClick={() => { setDrawerOpen(false); onPrivacy(); }} className="block mb-3 underline underline-offset-2">Analytics settings</button>
            All rights reserved @ Terra-Classic.money 2026 - Designed and
            developed by{" "}
            <a
              href="https://dawidskinder.pl"
              className="underline underline-offset-2"
            >
              DawidSkinder.pl
            </a>
          </div>
        </div>
      </dialog>
    </div>
  );
}
