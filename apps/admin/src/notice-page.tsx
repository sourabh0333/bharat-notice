// The notice editor: everything needed to take one notice from draft to
// published (or to correct it), in the order of the intake steps.
import { useState, type ReactNode } from "react";
import { useParams, Link } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { get, openStoredFile, send, type Row } from "./api.ts";
import { can, EDITORS, ErrorNote, fmtDate, useMe, useReference, VERIFIERS, type Role } from "./common.tsx";

const GROUPS = ["source", "issuer_reference", "dates", "eligibility", "fees_benefits", "application", "category_tags"];
const LANGS = [["bn", "Bengali"], ["hi", "Hindi"], ["en", "English"]] as const;
const JSON_FACTS = ["age_criteria", "fees", "benefits", "later_key_dates", "where_applies", "correction_info", "category_fields"];
const TEXT_FACTS = ["reference_number", "source_url", "apply_url"];
const DATE_FACTS = ["publication_date", "application_start_date", "application_end_date"];

interface Detail {
  notice: Row; versions: Row[]; version: Row; items: Row[]; translations: Row[]; field_statuses: Row[];
  documents: Row[]; readings: Row[]; language_checks: Row[]; markers: Row[]; field_rules: { field_name: string; level: string }[];
}

const s = (v: unknown): string => (v === null || v === undefined ? "" : String(v));

export function NoticePage(): ReactNode {
  const { id } = useParams();
  const qc = useQueryClient();
  const me = useMe();
  const role = me.data?.admin.role;
  const [versionId, setVersionId] = useState<string | undefined>(undefined);
  const detail = useQuery({
    queryKey: ["notice", id, versionId],
    queryFn: () => get<Detail>(`/notices/${id}${versionId === undefined ? "" : `?version=${versionId}`}`),
  });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["notice", id] }); void qc.invalidateQueries({ queryKey: ["notices"] }); };
  if (detail.isLoading) return <p>Loading…</p>;
  if (detail.data === undefined) return <ErrorNote error={detail.error} />;
  const d = detail.data;
  const v = d.version;
  const vid = s(v["id"]);
  const isDraft = v["status"] === "draft" && v["abandoned_at"] === null;
  const english = d.translations.find((t) => t["language"] === "en");
  const activeMarker = d.markers.find((m) => m["cleared_at"] === null);
  const props = { d, vid, role, isDraft, refresh };
  return (
    <>
      <p><Link to="/">← Notices</Link></p>
      <h1>Notice {s(d.notice["id"])}: {s(english?.["title"]) || "(no English title yet)"}</h1>
      <p className="row">
        <span className={`pill ${s(d.notice["lifecycle"])}`}>{s(d.notice["lifecycle"]).replaceAll("_", " ")}</span>
        <span>{s(d.notice["category_code"]).replaceAll("_", " ")}</span>
        <label htmlFor="ver">Version</label>
        <select id="ver" value={vid} onChange={(e) => setVersionId(e.target.value)}>
          {d.versions.map((x) => <option key={s(x["id"])} value={s(x["id"])}>v{s(x["version_no"])} · {s(x["status"])}{x["abandoned_at"] ? " (abandoned)" : ""}</option>)}
        </select>
        {!isDraft && <span className="muted">This version cannot be changed.</span>}
      </p>
      {activeMarker && <p className="banner">Under correction: {s(activeMarker["reason"])}. Citizens see a warning to confirm on the official site.</p>}
      {v["change_reason"] ? <p className="muted">Reason for this version: {s(v["change_reason"])}{v["is_correction_by_bharat_notice"] ? " (correction by Bharat Notice)" : ""}</p> : null}
      {/* Keyed by version, so form state resets when another version is shown. */}
      <div key={vid}>
        <Evidence {...props} />
        <Facts {...props} />
        <Fields {...props} />
        <Items {...props} />
        <Languages {...props} />
        <Readings {...props} />
        <Publishing {...props} />
      </div>
      <p><Link to={`/audit?entity=notice_version&entity_id=${vid}`}>Audit trail of this version →</Link></p>
    </>
  );
}

interface P { d: Detail; vid: string; role: Role | undefined; isDraft: boolean; refresh: () => void }

function useAction<T>(fn: (arg: T) => Promise<unknown>, refresh: () => void) {
  return useMutation({ mutationFn: fn, onSuccess: refresh });
}

function Evidence({ d, vid, role, isDraft, refresh }: P): ReactNode {
  const docs = useQuery({ queryKey: ["documents"], queryFn: () => get<{ documents: Row[] }>("/documents"), enabled: isDraft });
  const [pick, setPick] = useState("");
  const link = useAction(() => send("POST", `/versions/${vid}/documents`, { document_id: Number(pick) }), refresh);
  return (
    <section>
      <h2>1. Official source and evidence</h2>
      <p className="muted">Open the official document beside this window and check every fact against it.</p>
      <ul>
        {d.documents.map((doc) => (
          <li key={s(doc["id"])}>
            Document {s(doc["id"])} ({s(doc["form"]).replace("_", "-")}, {s(doc["page_count"]) || "?"} pages, SHA-256 {s(doc["sha256"]).slice(0, 12)}…):{" "}
            {doc["file_url"] ? <a href={s(doc["file_url"])} target="_blank" rel="noreferrer noopener">official file</a> : null}{" · "}
            <a href={s(doc["source_page_url"])} target="_blank" rel="noreferrer noopener">official page</a>
            {doc["form"] === "stored" && <> · <button className="link" onClick={() => void openStoredFile(Number(doc["id"]))}>stored copy</button></>}
          </li>
        ))}
        {d.documents.length === 0 && <li className="muted">No evidence linked yet. Register it under Documents, then link it here.</li>}
      </ul>
      {isDraft && can(role, EDITORS) && (
        <form className="row" onSubmit={(e) => { e.preventDefault(); link.mutate(undefined); }}>
          <select aria-label="Document to link" value={pick} onChange={(e) => setPick(e.target.value)} required>
            <option value="">Choose a registered document…</option>
            {docs.data?.documents.map((doc) => <option key={s(doc["id"])} value={s(doc["id"])}>{s(doc["id"])}: {s(doc["file_url"] ?? doc["source_page_url"])}</option>)}
          </select>
          <button type="submit" disabled={link.isPending}>Link as evidence</button>
          <ErrorNote error={link.error} />
        </form>
      )}
    </section>
  );
}

function Facts({ d, vid, role, isDraft, refresh }: P): ReactNode {
  const ref = useReference();
  const v = d.version;
  const initial = Object.fromEntries([
    ["issuing_body_id", s(v["issuing_body_id"])],
    ...[...TEXT_FACTS, ...DATE_FACTS].map((f) => [f, s(v[f])]),
    ...JSON_FACTS.map((f) => [f, v[f] === null || v[f] === undefined ? "" : JSON.stringify(v[f], null, 1)]),
  ]) as Record<string, string>;
  const [form, setForm] = useState(initial);
  const [override, setOverride] = useState("");
  const [jsonError, setJsonError] = useState<string | null>(null);
  const save = useAction(() => {
    const body: Record<string, unknown> = {};
    for (const [field, value] of Object.entries(form)) {
      if (value === initial[field]) continue;
      if (field === "issuing_body_id") body[field] = value === "" ? null : Number(value);
      else if (JSON_FACTS.includes(field)) body[field] = value.trim() === "" ? (field === "category_fields" ? {} : null) : JSON.parse(value);
      else body[field] = value.trim() === "" ? null : value.trim();
    }
    if (override.trim() !== "") body["url_override_reason"] = override.trim();
    return send("PATCH", `/versions/${vid}`, body);
  }, refresh);
  const editable = isDraft && can(role, EDITORS);
  const submit = () => {
    for (const f of JSON_FACTS) {
      const value = form[f] ?? "";
      if (value.trim() === "") continue;
      try { JSON.parse(value); } catch { setJsonError(`${f} is not valid JSON`); return; }
    }
    setJsonError(null);
    save.mutate(undefined);
  };
  const set = (f: string) => (e: { target: { value: string } }) => setForm({ ...form, [f]: e.target.value });
  return (
    <section>
      <h2>2. Facts (entered once, shown in every language)</h2>
      <div className="grid">
        <label htmlFor="f-ib">Issuing body</label>
        <select id="f-ib" value={form["issuing_body_id"]} onChange={set("issuing_body_id")} disabled={!editable}>
          <option value="">—</option>
          {ref.data?.issuing_bodies.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        {[...TEXT_FACTS, ...DATE_FACTS].map((f) => (
          <FactInput key={f} id={`f-${f}`} label={f.replaceAll("_", " ")} type={DATE_FACTS.includes(f) ? "date" : "text"} value={form[f] ?? ""} onChange={set(f)} disabled={!editable} />
        ))}
        {JSON_FACTS.map((f) => (
          <FactArea key={f} id={`f-${f}`} label={`${f.replaceAll("_", " ")} (JSON)`} value={form[f] ?? ""} onChange={set(f)} disabled={!editable} />
        ))}
      </div>
      {editable && (
        <div className="row">
          {role === "owner" && <input aria-label="Link override reason (Owner)" placeholder="Override reason for a link outside the official list (Owner, logged)" value={override} onChange={(e) => setOverride(e.target.value)} />}
          <button onClick={submit} disabled={save.isPending}>Save facts</button>
          {jsonError && <p className="error">{jsonError}</p>}
          <ErrorNote error={save.error} />
          {save.isSuccess && <span className="ok">Saved</span>}
        </div>
      )}
    </section>
  );
}

function FactInput(p: { id: string; label: string; type: string; value: string; onChange: (e: { target: { value: string } }) => void; disabled: boolean }): ReactNode {
  return <><label htmlFor={p.id}>{p.label}</label><input id={p.id} type={p.type} value={p.value} onChange={p.onChange} disabled={p.disabled} /></>;
}
function FactArea(p: { id: string; label: string; value: string; onChange: (e: { target: { value: string } }) => void; disabled: boolean }): ReactNode {
  return <><label htmlFor={p.id}>{p.label}</label><textarea id={p.id} rows={2} value={p.value} onChange={p.onChange} disabled={p.disabled} /></>;
}

function Fields({ d, vid, role, isDraft, refresh }: P): ReactNode {
  return (
    <section>
      <h2>3. Field determinations (category rules: R must be verified; D must be settled; O optional)</h2>
      <table>
        <thead><tr><th>Field</th><th>Rule</th><th>Status</th><th>Note</th>{isDraft && can(role, EDITORS) && <th>Set</th>}</tr></thead>
        <tbody>
          {d.field_rules.map((rule) => {
            const current = d.field_statuses.find((f) => f["field_name"] === rule.field_name);
            return <FieldRow key={rule.field_name} rule={rule} current={current} p={{ d, vid, role, isDraft, refresh }} />;
          })}
        </tbody>
      </table>
    </section>
  );
}

function FieldRow({ rule, current, p }: { rule: { field_name: string; level: string }; current: Row | undefined; p: P }): ReactNode {
  const status = s(current?.["status"]) || "missing";
  const [next, setNext] = useState(status === "missing" ? "unverified" : status);
  const [note, setNote] = useState(s(current?.["note"]));
  const doc = s(p.d.documents[0]?.["id"]);
  const save = useAction(() => send("PUT", `/versions/${p.vid}/fields/${rule.field_name}`, {
    status: next, note: note.trim() === "" ? null : note.trim(), document_id: doc === "" ? null : Number(doc),
  }), p.refresh);
  const choices = can(p.role, VERIFIERS) ? ["verified", "not_stated", "not_applicable", "unverified"] : ["unverified"];
  const blocking = (rule.level === "R" && status !== "verified") || (rule.level === "D" && !["verified", "not_stated", "not_applicable"].includes(status));
  return (
    <tr className={blocking ? "blocking" : ""}>
      <td>{rule.field_name.replaceAll("_", " ")}</td>
      <td>{rule.level}</td>
      <td><span className={`pill ${status}`}>{status.replaceAll("_", " ")}</span></td>
      <td>{s(current?.["note"])}</td>
      {p.isDraft && can(p.role, EDITORS) && (
        <td className="row">
          <select aria-label={`Status of ${rule.field_name}`} value={next} onChange={(e) => setNext(e.target.value)}>
            {choices.map((c) => <option key={c} value={c}>{c.replaceAll("_", " ")}</option>)}
          </select>
          <input aria-label={`Note for ${rule.field_name}`} placeholder="note (needed for not stated / not applicable)" value={note} onChange={(e) => setNote(e.target.value)} />
          <button onClick={() => save.mutate(undefined)} disabled={save.isPending}>Set</button>
          <ErrorNote error={save.error} />
        </td>
      )}
    </tr>
  );
}

function Items({ d, vid, role, isDraft, refresh }: P): ReactNode {
  const [item, setItem] = useState({ kind: "eligibility", position: "1", text_bn: "", text_hi: "", text_en: "" });
  const add = useAction(() => send("POST", `/versions/${vid}/items`, { ...item, position: Number(item.position) }), refresh);
  return (
    <section>
      <h2>4. Lists (eligibility, qualifications, documents, steps, benefits), in all three languages</h2>
      <table>
        <thead><tr><th>Kind</th><th>#</th><th>Bengali</th><th>Hindi</th><th>English</th></tr></thead>
        <tbody>{d.items.map((i) => <tr key={s(i["id"])}><td>{s(i["kind"])}</td><td>{s(i["position"])}</td><td lang="bn">{s(i["text_bn"])}</td><td lang="hi">{s(i["text_hi"])}</td><td>{s(i["text_en"])}</td></tr>)}</tbody>
      </table>
      {isDraft && can(role, EDITORS) && (
        <form className="row" onSubmit={(e) => { e.preventDefault(); add.mutate(undefined); }}>
          <select aria-label="Item kind" value={item.kind} onChange={(e) => setItem({ ...item, kind: e.target.value })}>
            {["eligibility", "qualification", "document", "step", "benefit"].map((k) => <option key={k}>{k}</option>)}
          </select>
          <input aria-label="Position" type="number" min={1} value={item.position} onChange={(e) => setItem({ ...item, position: e.target.value })} className="narrow" />
          <input aria-label="Bengali text" lang="bn" placeholder="Bengali" value={item.text_bn} onChange={(e) => setItem({ ...item, text_bn: e.target.value })} />
          <input aria-label="Hindi text" lang="hi" placeholder="Hindi" value={item.text_hi} onChange={(e) => setItem({ ...item, text_hi: e.target.value })} />
          <input aria-label="English text" placeholder="English" value={item.text_en} onChange={(e) => setItem({ ...item, text_en: e.target.value })} />
          <button type="submit" disabled={add.isPending}>Add</button>
          <ErrorNote error={add.error} />
        </form>
      )}
    </section>
  );
}

function Languages({ d, vid, role, isDraft, refresh }: P): ReactNode {
  return (
    <section>
      <h2>5. Bengali, Hindi and English texts</h2>
      <p className="muted">Each language is verified separately after the facts have been read. Editing a verified text returns it to draft.</p>
      <div className="langs">{LANGS.map(([code, name]) => <LanguageBox key={code} code={code} name={name} p={{ d, vid, role, isDraft, refresh }} />)}</div>
    </section>
  );
}

function LanguageBox({ code, name, p }: { code: string; name: string; p: P }): ReactNode {
  const t = p.d.translations.find((x) => x["language"] === code);
  const [text, setText] = useState({ title: s(t?.["title"]), summary: s(t?.["summary"]), details: s(t?.["details"]), search_keywords: s(t?.["search_keywords"]) });
  const [reference, setReference] = useState(code === "en" ? "bn" : "en");
  const save = useAction(() => send("PUT", `/versions/${p.vid}/translations/${code}`, text), p.refresh);
  const verify = useAction(() => send("POST", `/versions/${p.vid}/languages/${code}/verify`, { reference_language: reference }), p.refresh);
  const editable = p.isDraft && can(p.role, EDITORS);
  const status = s(t?.["status"]) || "missing";
  return (
    <div className="lang" lang={code}>
      <h3>{name} <span className={`pill ${status}`}>{status}</span></h3>
      {(["title", "summary", "details", "search_keywords"] as const).map((f) => (
        <label key={f}>{f.replace("_", " ")}
          {f === "title" ? <input value={text[f]} disabled={!editable} onChange={(e) => setText({ ...text, [f]: e.target.value })} />
            : <textarea rows={f === "details" ? 5 : 2} value={text[f]} disabled={!editable} onChange={(e) => setText({ ...text, [f]: e.target.value })} />}
        </label>
      ))}
      {editable && <button onClick={() => save.mutate(undefined)} disabled={save.isPending}>Save {name}</button>}
      {p.isDraft && can(p.role, VERIFIERS) && t !== undefined && (
        <div className="row">
          <label>checked against
            <select value={reference} onChange={(e) => setReference(e.target.value)}>{LANGS.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select>
          </label>
          <button onClick={() => verify.mutate(undefined)} disabled={verify.isPending}>Verify {name}</button>
        </div>
      )}
      <ErrorNote error={save.error ?? verify.error} />
    </div>
  );
}

function Readings({ d, vid, role, isDraft, refresh }: P): ReactNode {
  const doc = s(d.documents[0]?.["id"]);
  const read = useAction((body: Record<string, unknown>) => send("POST", `/versions/${vid}/readings`, { ...body, document_id: Number(doc) }), refresh);
  const firsts = d.readings.filter((r) => r["kind"] === "first_reading");
  const seconds = d.readings.filter((r) => r["kind"] === "second_pass");
  const allowed = isDraft && can(role, VERIFIERS) && doc !== "";
  return (
    <section>
      <h2>6. Verification readings (against document {doc || "—"})</h2>
      <table>
        <thead><tr><th>Field group</th><th>First reading</th>{allowed && <th />}</tr></thead>
        <tbody>
          {GROUPS.map((g) => {
            const done = firsts.find((r) => r["field_group"] === g);
            return <tr key={g}><td>{g.replaceAll("_", " ")}</td><td>{done ? fmtDate(done["verified_at"]) : <span className="pill missing">not read</span>}</td>
              {allowed && <td><button onClick={() => read.mutate({ kind: "first_reading", field_group: g })} disabled={read.isPending}>Record reading</button></td>}</tr>;
          })}
          <tr><td><strong>Next-day re-check</strong> (on a later day than the last first reading)</td>
            <td>{seconds.length > 0 ? fmtDate(seconds[seconds.length - 1]?.["verified_at"]) : <span className="pill missing">not done</span>}</td>
            {allowed && <td><button onClick={() => read.mutate({ kind: "second_pass" })} disabled={read.isPending}>Record re-check</button></td>}</tr>
        </tbody>
      </table>
      <ErrorNote error={read.error} />
    </section>
  );
}

function Publishing({ d, vid, role, isDraft, refresh }: P): ReactNode {
  const lifecycle = s(d.notice["lifecycle"]);
  const noticeId = s(d.notice["id"]);
  const [reason, setReason] = useState("");
  const [ourError, setOurError] = useState(false);
  const transition = useAction((to: string) => send("POST", `/notices/${noticeId}/transitions`, reason.trim() === "" ? { to } : { to, reason: reason.trim() }), refresh);
  const publish = useAction(() => send("POST", `/versions/${vid}/publish`), refresh);
  const correct = useAction(() => send("POST", `/notices/${noticeId}/corrections`, { reason: reason.trim(), by_bharat_notice: ourError }), refresh);
  const abandon = useAction(() => send("POST", `/versions/${vid}/abandon`, { reason: reason.trim() }), refresh);
  const NEXT: Record<string, string[]> = {
    awaiting_review: ["in_review"], in_review: ["awaiting_languages", "awaiting_information", "rejected"],
    awaiting_languages: ["rejected", "expired_unverified"], published: ["withdrawn", "closed"], closed: ["withdrawn"],
  };
  return (
    <section>
      <h2>7. Stage, publishing and corrections</h2>
      <label>Reason (needed to withdraw, correct or abandon)
        <input value={reason} onChange={(e) => setReason(e.target.value)} />
      </label>
      <div className="row">
        {role === "owner" && (NEXT[lifecycle] ?? []).map((to) => (
          <button key={to} onClick={() => transition.mutate(to)} disabled={transition.isPending}>Move to {to.replaceAll("_", " ")}</button>
        ))}
        {isDraft && can(role, VERIFIERS) && <button className="primary" onClick={() => publish.mutate(undefined)} disabled={publish.isPending}>Publish this version</button>}
        {lifecycle === "published" && can(role, EDITORS) && (
          <>
            <label className="inline"><input type="checkbox" checked={ourError} onChange={(e) => setOurError(e.target.checked)} /> Bharat Notice's own error</label>
            <button onClick={() => correct.mutate(undefined)} disabled={correct.isPending || reason.trim() === ""}>Start correction</button>
          </>
        )}
        {isDraft && lifecycle === "update_pending" && role === "owner" && (
          <button onClick={() => abandon.mutate(undefined)} disabled={abandon.isPending || reason.trim() === ""}>Abandon this correction</button>
        )}
      </div>
      <ErrorNote error={transition.error ?? publish.error ?? correct.error ?? abandon.error} />
      {publish.isSuccess && <p className="ok">Published.</p>}
    </section>
  );
}
