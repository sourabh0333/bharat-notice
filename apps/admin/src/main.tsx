import { StrictMode, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, Link, NavLink, Outlet, RouterProvider, useNavigate } from "react-router";
import { QueryClient, QueryClientProvider, useMutation, useQuery } from "@tanstack/react-query";
import { get, send, setSignedInEmail, signedInEmail, type Row } from "./api.ts";
import { ErrorNote, useMe, useReference } from "./common.tsx";
import { NoticePage } from "./notice-page.tsx";
import { AuditPage, DocumentsPage, SettingsPage } from "./other-pages.tsx";
import "./styles.css";

function SignIn(): ReactNode {
  const [email, setEmail] = useState(signedInEmail() ?? "");
  return (
    <main className="signin">
      <h1>Bharat Notice admin</h1>
      <p className="muted">Local development sign-in. Production uses Cloudflare Access.</p>
      <form onSubmit={(e) => { e.preventDefault(); setSignedInEmail(email); location.reload(); }}>
        <label htmlFor="email">Admin e-mail</label>
        <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <button type="submit">Sign in</button>
      </form>
    </main>
  );
}

function Layout(): ReactNode {
  const me = useMe();
  if (me.isLoading) return <p className="pad">Loading…</p>;
  if (me.isError || me.data === undefined) {
    return <><SignIn />{signedInEmail() !== null && <div className="pad"><ErrorNote error={me.error} /></div>}</>;
  }
  const admin = me.data.admin;
  return (
    <div className="shell">
      <header className="topbar">
        <strong>Bharat Notice admin</strong>
        <nav>
          <NavLink to="/" end>Notices</NavLink>
          <NavLink to="/documents">Documents</NavLink>
          <NavLink to="/audit">Audit log</NavLink>
          {admin.role === "owner" && <NavLink to="/settings">Settings</NavLink>}
        </nav>
        <span className="who">{admin.displayName} · {admin.role}
          <button className="link" onClick={() => { setSignedInEmail(null); location.reload(); }}>Sign out</button>
        </span>
      </header>
      <main className="content"><Outlet /></main>
    </div>
  );
}

function NoticesPage(): ReactNode {
  const navigate = useNavigate();
  const me = useMe();
  const ref = useReference();
  const [category, setCategory] = useState("jobs_recruitment");
  const list = useQuery({ queryKey: ["notices"], queryFn: () => get<{ notices: Row[] }>("/notices") });
  const create = useMutation({
    mutationFn: () => send<{ notice_id: number }>("POST", "/notices", { category_code: category }),
    onSuccess: (r) => navigate(`/notices/${r.notice_id}`),
  });
  const canEdit = me.data?.admin.role !== "viewer";
  return (
    <>
      <h1>Notices</h1>
      {canEdit && (
        <form className="row" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
          <label htmlFor="cat">New notice in</label>
          <select id="cat" value={category} onChange={(e) => setCategory(e.target.value)}>
            {ref.data?.categories.map((c) => <option key={c.code} value={c.code}>{c.label_en}</option>)}
          </select>
          <button type="submit" disabled={create.isPending}>Create draft</button>
          <ErrorNote error={create.error} />
        </form>
      )}
      <ErrorNote error={list.error} />
      <table>
        <thead><tr><th>#</th><th>Title (English)</th><th>Category</th><th>Stage</th><th>Last checked</th></tr></thead>
        <tbody>
          {list.data?.notices.map((n) => (
            <tr key={String(n["id"])}>
              <td><Link to={`/notices/${String(n["id"])}`}>{String(n["id"])}</Link></td>
              <td>{String(n["title_en"] ?? "(no title yet)")}</td>
              <td>{String(n["category_code"])}</td>
              <td><span className={`pill ${String(n["lifecycle"])}`}>{String(n["lifecycle"]).replaceAll("_", " ")}</span>
                {n["under_correction"] === true && <span className="pill warn">under correction</span>}</td>
              <td>{n["last_checked_at"] ? new Date(String(n["last_checked_at"])).toLocaleDateString("en-IN") : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      { index: true, element: <NoticesPage /> },
      { path: "notices/:id", element: <NoticePage /> },
      { path: "documents", element: <DocumentsPage /> },
      { path: "audit", element: <AuditPage /> },
      { path: "settings", element: <SettingsPage /> },
    ],
  },
]);

const queryClient = new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false } } });

const root = document.getElementById("root");
if (root !== null) {
  createRoot(root).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}><RouterProvider router={router} /></QueryClientProvider>
    </StrictMode>,
  );
}
