import { useLocation } from "react-router-dom";
import pages from "../page-metadata.json";
import catalog from "../generated/catalog.json";

export default function useDataset() {
  const { pathname } = useLocation();
  const path = pathname.toLowerCase().replace(/\/+$/, "") + "/";
  const key = Object.hasOwn(catalog, path) ? path : pages[0].path;
  return catalog[key as keyof typeof catalog];
}
