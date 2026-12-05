// The dashboard's only way to the server: the local admin API under /v1/admin.
// Every change gets a fresh Idempotency-Key (S12); the sign-in stand-in sends
// the chosen admin's e-mail (development only; Cloudflare Access later).

const EMAIL_KEY = "bn-admin-email";

export function signedInEmail(): string | null {
  try {
    return localStorage.getItem(EMAIL_KEY);
  } catch {
    return null;
  }
}

export function setSignedInEmail(email: string | null): void {
  try {
    if (email === null) localStorage.removeItem(EMAIL_KEY);
    else localStorage.setItem(EMAIL_KEY, email.trim().toLowerCase());
  } catch {
    // Storage unavailable: the user signs in again next time.
  }
}

export class ApiError extends Error {
  readonly status: number;
  readonly detail: string | undefined;
  constructor(status: number, title: string, detail?: string) {
    super(title);
    this.status = status;
    this.detail = detail;
  }
}

function headers(extra: Record<string, string> = {}): Record<string, string> {
  const email = signedInEmail();
  return email === null ? extra : { ...extra, "x-dev-admin-email": email };
}

async function handle<T>(response: Response): Promise<T> {
  const type = response.headers.get("content-type") ?? "";
  const body: unknown = type.includes("json") ? await response.json() : null;
  if (!response.ok) {
    const p = (body ?? {}) as { title?: string; detail?: string };
    throw new ApiError(response.status, p.title ?? `Error ${response.status}`, p.detail);
  }
  return body as T;
}

const newKey = (): string => crypto.randomUUID().replaceAll("-", "");

export async function get<T>(path: string): Promise<T> {
  return handle<T>(await fetch(`/v1/admin${path}`, { headers: headers() }));
}

export async function send<T>(method: "POST" | "PUT" | "PATCH", path: string, body: unknown = {}): Promise<T> {
  return handle<T>(await fetch(`/v1/admin${path}`, {
    method,
    headers: headers({ "content-type": "application/json", "idempotency-key": newKey() }),
    body: JSON.stringify(body),
  }));
}

export async function upload<T>(form: FormData): Promise<T> {
  return handle<T>(await fetch("/v1/admin/documents", { method: "POST", headers: headers({ "idempotency-key": newKey() }), body: form }));
}

/** Opens a stored evidence copy (it needs the sign-in header, so no plain link). */
export async function openStoredFile(documentId: number): Promise<void> {
  const response = await fetch(`/v1/admin/documents/${documentId}/file`, { headers: headers() });
  if (!response.ok) throw new ApiError(response.status, "The stored copy could not be opened");
  const url = URL.createObjectURL(await response.blob());
  window.open(url, "_blank", "noopener");
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function errorText(error: unknown): string {
  if (error instanceof ApiError) return error.detail !== undefined ? `${error.message}: ${error.detail}` : error.message;
  return error instanceof Error ? error.message : String(error);
}

export type Row = Record<string, unknown>;
