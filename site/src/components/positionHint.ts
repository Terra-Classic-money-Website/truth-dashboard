import type { SyntheticEvent } from "react";

// A centered explanation can extend past the last card on narrow screens.
export function positionHint(event: SyntheticEvent<HTMLSpanElement>) {
  const hint = event.currentTarget.querySelector<HTMLElement>(".governance-hint");
  if (!hint) return;
  const { left, width } = event.currentTarget.getBoundingClientRect();
  const center = left + width / 2;
  const margin = hint.offsetWidth / 2 + 12;
  const bounded = Math.max(margin, Math.min(center, document.documentElement.clientWidth - margin));
  hint.style.marginLeft = `${bounded - center}px`;
}
