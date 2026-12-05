import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { errorText, get } from "./api.ts";

export type Role = "owner" | "editor" | "verifier" | "viewer";
export interface Me { admin: { id: number; email: string; displayName: string; role: Role } }
export interface Reference {
  categories: { code: string; label_en: string }[];
  field_rules: { category_code: string; field_name: string; level: string }[];
  districts: { code: string; name_en: string }[];
  issuing_bodies: { id: string; name: string; jurisdiction: string; district_code: string | null }[];
  official_domains: { domain: string; reuse_level: number }[];
}

export const useMe = () => useQuery({ queryKey: ["me"], queryFn: () => get<Me>("/me"), retry: false });
export const useReference = () => useQuery({ queryKey: ["reference"], queryFn: () => get<Reference>("/reference") });

export const EDITORS: Role[] = ["owner", "editor", "verifier"];
export const VERIFIERS: Role[] = ["owner", "verifier"];
export const can = (role: Role | undefined, roles: Role[]): boolean => role !== undefined && roles.includes(role);

export function ErrorNote({ error }: { error: unknown }): ReactNode {
  return error ? <p className="error" role="alert">{errorText(error)}</p> : null;
}

export const fmtDate = (value: unknown): string =>
  value === null || value === undefined || value === "" ? "—" : new Date(String(value)).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
