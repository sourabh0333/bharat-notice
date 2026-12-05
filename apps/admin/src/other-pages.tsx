// Documents (evidence register), the audit log, and Owner settings (official
// domains, admin users).
import { useState, type ReactNode } from "react";
import { useSearchParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { get, openStoredFile, send, upload, type Row } from "./api.ts";
import { can, EDITORS, ErrorNote, fmtDate, useMe, useReference } from "./common.tsx";

const s = (v: unknown): string => (v === null || v === undefined ? "" : String(v));

export function DocumentsPage(): ReactNode {
  const qc = useQueryClient();
  const me = useMe();
  const list = useQuery({ queryKey: ["documents"], queryFn: () => get<{ documents: Row[] }>("/documents") });
  const refresh = () => void qc.invalidateQueries({ queryKey: ["documents"] });
  const [file, setFile] = useState<File | null>(null);
  const [meta, setMeta] = useState({ source_page_url: "", file_url: "", retrieved_at: new Date().toISOString().slice(0, 10), page_count: "" });
  const [ref, setRef] = useState({ sha256: "", size_bytes: "", page_count: "", source_page_url: "", file_url: "", retrieved_at: new Date().toISOString().slice(0, 10) });
  const stored = useMutation({
    mutationFn: () => {
      const form = new FormData();
      if (file !== null) form.set("file", file);
      for (const [k, v] of Object.entries(meta)) if (v.trim() !== "") form.set(k, v.trim());
      return upload(form);
    },
    onSuccess: refresh,
  });
  const reference = useMutation({
    mutationFn: () => send("POST", "/documents/reference", {
      sha256: ref.sha256.trim().toLowerCase(), size_bytes: Number(ref.size_bytes), page_count: ref.page_count === "" ? null : Number(ref.page_count),
      source_page_url: ref.source_page_url.trim(), file_url: ref.file_url.trim() === "" ? null : ref.file_url.trim(), retrieved_at: ref.retrieved_at,
    }),
    onSuccess: refresh,
  });
  const editable = can(me.data?.admin.role, EDITORS);
  return (
    <>
      <h1>Documents (evidence)</h1>
      <p className="muted">Links must be https on the official-domain list (an Owner adds domains in Settings after reading each site's terms).</p>
      {editable && (
        <div className="two">
          <form className="card" onSubmit={(e) => { e.preventDefault(); stored.mutate(); }}>
            <h2>Upload a stored copy (PDF)</h2>
            <input aria-label="PDF file" type="file" accept="application/pdf" required onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            <label>Official page<input value={meta.source_page_url} required onChange={(e) => setMeta({ ...meta, source_page_url: e.target.value })} /></label>
            <label>Official file link<input value={meta.file_url} onChange={(e) => setMeta({ ...meta, file_url: e.target.value })} /></label>
            <label>Retrieved on<input type="date" value={meta.retrieved_at} onChange={(e) => setMeta({ ...meta, retrieved_at: e.target.value })} /></label>
            <label>Pages<input type="number" min={0} value={meta.page_count} onChange={(e) => setMeta({ ...meta, page_count: e.target.value })} /></label>
            <button type="submit" disabled={stored.isPending}>Upload</button>
            <ErrorNote error={stored.error} />
          </form>
          <form className="card" onSubmit={(e) => { e.preventDefault(); reference.mutate(); }}>
            <h2>Record a reference only (no copy kept)</h2>
            <label>SHA-256<input value={ref.sha256} required pattern="[0-9a-fA-F]{64}" onChange={(e) => setRef({ ...ref, sha256: e.target.value })} /></label>
            <label>Size (bytes)<input type="number" min={1} required value={ref.size_bytes} onChange={(e) => setRef({ ...ref, size_bytes: e.target.value })} /></label>
            <label>Pages<input type="number" min={0} value={ref.page_count} onChange={(e) => setRef({ ...ref, page_count: e.target.value })} /></label>
            <label>Official page<input value={ref.source_page_url} required onChange={(e) => setRef({ ...ref, source_page_url: e.target.value })} /></label>
            <label>Official file link<input value={ref.file_url} onChange={(e) => setRef({ ...ref, file_url: e.target.value })} /></label>
            <label>Retrieved on<input type="date" value={ref.retrieved_at} onChange={(e) => setRef({ ...ref, retrieved_at: e.target.value })} /></label>
            <button type="submit" disabled={reference.isPending}>Record</button>
            <ErrorNote error={reference.error} />
          </form>
        </div>
      )}
      <ErrorNote error={list.error} />
      <table>
        <thead><tr><th>#</th><th>Form</th><th>Official file</th><th>SHA-256</th><th>Retrieved</th><th /></tr></thead>
        <tbody>
          {list.data?.documents.map((d) => (
            <tr key={s(d["id"])}>
              <td>{s(d["id"])}</td><td>{s(d["form"]).replace("_", "-")}</td>
              <td><a href={s(d["file_url"] ?? d["source_page_url"])} target="_blank" rel="noreferrer noopener">{s(d["file_url"] ?? d["source_page_url"])}</a></td>
              <td className="mono">{s(d["sha256"]).slice(0, 16)}…</td><td>{fmtDate(d["retrieved_at"])}</td>
              <td>{d["form"] === "stored" && <button className="link" onClick={() => void openStoredFile(Number(d["id"]))}>open copy</button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

export function AuditPage(): ReactNode {
  const [params] = useSearchParams();
  const query = params.toString();
  const list = useQuery({ queryKey: ["audit", query], queryFn: () => get<{ entries: Row[] }>(`/audit${query === "" ? "" : `?${query}`}`) });
  return (
    <>
      <h1>Audit log{params.get("entity_id") ? ` (${s(params.get("entity"))} ${s(params.get("entity_id"))})` : ""}</h1>
      <ErrorNote error={list.error} />
      <table>
        <thead><tr><th>When</th><th>Who</th><th>Action</th><th>On</th><th>Details</th></tr></thead>
        <tbody>
          {list.data?.entries.map((e) => (
            <tr key={s(e["id"])}>
              <td>{fmtDate(e["at"])}</td><td>{s(e["admin_email"])}</td><td>{s(e["action"])}</td>
              <td>{s(e["entity"])} {s(e["entity_id"])}</td><td className="mono">{JSON.stringify(e["details"])}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

export function SettingsPage(): ReactNode {
  const qc = useQueryClient();
  const ref = useReference();
  const users = useQuery({ queryKey: ["users"], queryFn: () => get<{ users: Row[] }>("/users") });
  const [domain, setDomain] = useState({ domain: "", reuse_level: "0" });
  const [user, setUser] = useState({ email: "", display_name: "", role: "editor" });
  const addDomain = useMutation({
    mutationFn: () => send("POST", "/official-domains", { domain: domain.domain.trim().toLowerCase(), reuse_level: Number(domain.reuse_level) }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["reference"] }),
  });
  const addUser = useMutation({ mutationFn: () => send("POST", "/users", user), onSuccess: () => void qc.invalidateQueries({ queryKey: ["users"] }) });
  const setUserState = useMutation({
    mutationFn: (u: { id: string; role: string; active: boolean }) => send("PATCH", `/users/${u.id}`, { role: u.role, active: u.active }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["users"] }),
  });
  return (
    <>
      <h1>Settings (Owner)</h1>
      <section>
        <h2>Official domains</h2>
        <p className="muted">Add a domain only after reading the site's terms. Reuse level 0: facts and link only; 1: keep an internal copy as evidence; 2: the copy may be offered to citizens.</p>
        <form className="row" onSubmit={(e) => { e.preventDefault(); addDomain.mutate(); }}>
          <input aria-label="Domain" placeholder="e.g. psc.wb.gov.in" required value={domain.domain} onChange={(e) => setDomain({ ...domain, domain: e.target.value })} />
          <select aria-label="Reuse level" value={domain.reuse_level} onChange={(e) => setDomain({ ...domain, reuse_level: e.target.value })}>
            <option value="0">0 – facts and link</option><option value="1">1 – internal copy</option><option value="2">2 – copy for citizens</option>
          </select>
          <button type="submit" disabled={addDomain.isPending}>Add domain</button>
          <ErrorNote error={addDomain.error} />
        </form>
        <ul>{ref.data?.official_domains.map((d) => <li key={d.domain}>{d.domain} (level {d.reuse_level})</li>)}</ul>
      </section>
      <section>
        <h2>Admin users</h2>
        <form className="row" onSubmit={(e) => { e.preventDefault(); addUser.mutate(); }}>
          <input aria-label="E-mail" type="email" placeholder="e-mail" required value={user.email} onChange={(e) => setUser({ ...user, email: e.target.value })} />
          <input aria-label="Display name" placeholder="name" required value={user.display_name} onChange={(e) => setUser({ ...user, display_name: e.target.value })} />
          <select aria-label="Role" value={user.role} onChange={(e) => setUser({ ...user, role: e.target.value })}>
            {["owner", "editor", "verifier", "viewer"].map((r) => <option key={r}>{r}</option>)}
          </select>
          <button type="submit" disabled={addUser.isPending}>Add admin</button>
          <ErrorNote error={addUser.error} />
        </form>
        <ErrorNote error={users.error ?? setUserState.error} />
        <table>
          <thead><tr><th>E-mail</th><th>Name</th><th>Role</th><th>Active</th><th /></tr></thead>
          <tbody>
            {users.data?.users.map((u) => (
              <tr key={s(u["id"])}>
                <td>{s(u["email"])}</td><td>{s(u["display_name"])}</td><td>{s(u["role"])}</td><td>{u["active"] ? "yes" : "no"}</td>
                <td><button className="link" onClick={() => setUserState.mutate({ id: s(u["id"]), role: s(u["role"]), active: u["active"] !== true })}>
                  {u["active"] ? "Deactivate" : "Reactivate"}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
