import { useLocation, useNavigate } from "react-router-dom";

// Keep the canonical path, unrelated parameters and other controls intact.
export function useFilter<T extends string = string>(
  key: string, initial: T, allowed?: readonly string[],
): [T, (next: T) => void] {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(search);
  const raw = params.get(key);
  const value = raw !== null && (!allowed || allowed.includes(raw)) ? raw as T : initial;
  return [value, next => {
    if (next === initial) params.delete(key);
    else params.set(key, next);
    navigate({ pathname, search: params.toString() }, { replace: true, preventScrollReset: true });
  }];
}

export function useFlag(key: string, initial = false): [boolean, (value: boolean) => void] {
  const [value, setValue] = useFilter<string>(key, String(initial), ["true", "false"]);
  return [value === "true", next => setValue(String(next))];
}
