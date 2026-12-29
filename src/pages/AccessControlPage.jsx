import { useEffect, useState } from "react";
import { Search, Users, Workflow, UserPlus, RefreshCw, X, Loader2 } from "lucide-react";
import axiosInstance from "../api/axiosInstance";

const TABS = {
  LEADS: {
    label: "Leads",
    noun: "leads",
    icon: Users,
    grant: "/Leads/grant-access",
    list: (o) => `/Leads/access-grants/${o}`,
    revoke: (o, e) => `/Leads/access-revoke/${o}/${e}`,
  },
  PIPELINES: {
    label: "Pipelines",
    noun: "pipelines",
    icon: Workflow,
    grant: "/pipeline/grant-access",
    list: (o) => `/pipeline/access-grants/${o}`,
    revoke: (o, e) => `/pipeline/access-revoke/${o}/${e}`,
  },
};

// Replace these with the exact values from your Lead access enum.
const LEVELS = [
  { value: "VIEW", label: "View" },
  { value: "EDIT", label: "Edit" },
];

const TINTS = [
  "bg-emerald-100 text-emerald-800",
  "bg-sky-100 text-sky-800",
  "bg-amber-100 text-amber-800",
  "bg-violet-100 text-violet-800",
  "bg-rose-100 text-rose-800",
];

const unwrap = (res) => {
  const data = res.data?.data ?? res.data;
  return Array.isArray(data) ? data : [];
};
const same = (a, b) => String(a) === String(b);
const errorText = (e, fallback) => e.response?.data?.message || fallback;

const field =
  "h-11 rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10";

function Avatar({ name = "?", size = "h-9 w-9 text-xs" }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const tint = TINTS[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % TINTS.length];
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${size} ${tint}`}>
      {initials}
    </span>
  );
}

export default function AccessControlPage() {
  const [tab, setTab] = useState("LEADS");
  const [employees, setEmployees] = useState([]);
  const [loadingPeople, setLoadingPeople] = useState(true);
  const [ownerId, setOwnerId] = useState("");
  const [query, setQuery] = useState("");
  const [granteeId, setGranteeId] = useState("");
  const [level, setLevel] = useState("VIEW");
  const [result, setResult] = useState({ key: "", list: [] });
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState("");
  const [confirmId, setConfirmId] = useState("");
  const [message, setMessage] = useState(null);

  const view = TABS[tab];
  const key = `${tab}:${ownerId}:${reload}`;
  const loading = Boolean(ownerId) && result.key !== key;
  const grants = loading ? [] : result.list;
  const find = (id) => employees.find((e) => same(e.id, id));
  const owner = find(ownerId);
  const fail = (text) => setMessage({ error: true, text });

  useEffect(() => {
    axiosInstance
      .get("/users/employee")
      .then((res) => {
        const list = unwrap(res);
        setEmployees(list);
        if (list.length) setOwnerId(list[0].id);
      })
      .catch(() => fail("Unable to load employees. Refresh the page to try again."))
      .finally(() => setLoadingPeople(false));
  }, []);

  useEffect(() => {
    if (!ownerId) return;
    let stale = false; // ignore slow responses for a previous owner or tab
    axiosInstance
      .get(TABS[tab].list(ownerId))
      .then((res) => !stale && setResult({ key, list: unwrap(res) }))
      .catch(() => {
        if (stale) return;
        setResult({ key, list: [] });
        fail("Unable to load access grants.");
      });
    return () => {
      stale = true;
    };
  }, [tab, ownerId, reload, key]);

  const resetForm = () => {
    setGranteeId("");
    setConfirmId("");
    setMessage(null);
  };

  const handleGrant = async (event) => {
    event.preventDefault();
    if (!ownerId || !granteeId || same(ownerId, granteeId)) return;
    setBusy("grant");
    setMessage(null);
    try {
      await axiosInstance.post(view.grant, {
        ownerId,
        givenToEmployeeId: granteeId,
        ...(tab === "LEADS" && { accessLevel: level }),
      });
      setMessage({ text: "Access granted." });
      setGranteeId("");
      setReload((n) => n + 1);
    } catch (e) {
      fail(errorText(e, "Unable to grant access."));
    } finally {
      setBusy("");
    }
  };

  const handleRevoke = async (id) => {
    setBusy(id);
    try {
      await axiosInstance.delete(view.revoke(ownerId, id));
      setMessage({ text: "Access removed." });
      setConfirmId("");
      setReload((n) => n + 1);
    } catch (e) {
      fail(errorText(e, "Unable to remove access."));
    } finally {
      setBusy("");
    }
  };

  const people = employees.filter((e) =>
    `${e.name} ${e.emailId}`.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] w-full bg-white text-zinc-900 md:h-[calc(100vh-4rem)]">
      <div className="h-full">

        <div className="grid h-full md:grid-cols-[20rem_1fr] md:grid-rows-[minmax(0,1fr)]">
          <aside className="flex min-h-0 flex-col border-b border-zinc-200 p-3 md:border-b-0 md:border-r">
          <div className="mb-2 flex shrink-0 rounded-full bg-zinc-200/70 p-1">
            {Object.entries(TABS).map(([id, { label, icon: Icon }]) => (
              <button
                key={id}
                aria-pressed={tab === id}
                onClick={() => { setTab(id); resetForm(); }}
                className={`flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${
                  tab === id ? "bg-white text-emerald-800 shadow-sm" : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                <Icon size={16} /> {label}
              </button>
            ))}
          </div>
            <div className="relative mb-2 shrink-0">
              <Search size={16} className="absolute left-3 top-3.5 text-zinc-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find an owner"
                aria-label="Find an owner"
                className={`${field} w-full pl-9`}
              />
            </div>
            <ul className="max-h-56 space-y-1 overflow-y-auto md:max-h-none md:min-h-0 md:flex-1">
              {loadingPeople && <li className="p-3 text-sm text-zinc-500">Loading people…</li>}
              {!loadingPeople && !people.length && <li className="p-3 text-sm text-zinc-500">No matching people.</li>}
              {people.map((e) => (
                <li key={e.id}>
                  <button
                    onClick={() => { setOwnerId(e.id); resetForm(); }}
                    aria-current={same(e.id, ownerId)}
                    className={`flex w-full items-center gap-3 rounded-xl p-2.5 text-left ${
                      same(e.id, ownerId) ? "bg-emerald-50 ring-1 ring-emerald-200" : "hover:bg-zinc-50"
                    }`}
                  >
                    <Avatar name={e.name} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{e.name}</span>
                      <span className="block truncate text-xs text-zinc-500">{e.emailId}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          <main className="min-h-0 min-w-0 overflow-y-auto p-5 md:p-8">
            {!owner ? (
              <p className="py-20 text-center text-sm text-zinc-500">Select an owner to manage access.</p>
            ) : (
              <>
                <div className="flex items-center gap-4">
                  <Avatar name={owner.name} size="h-14 w-14 text-lg" />
                  <div className="min-w-0 flex-1">
                    <h2 className="text-xl font-semibold tracking-tight">{owner.name}’s {view.noun}</h2>
                    <p className="text-sm text-zinc-500">
                      {loading ? "Checking access…" : `Shared with ${grants.length} ${grants.length === 1 ? "person" : "people"}`}
                    </p>
                  </div>
                  <button
                    onClick={() => setReload((n) => n + 1)}
                    aria-label="Refresh"
                    className="rounded-full p-2 text-zinc-500 hover:bg-zinc-100"
                  >
                    <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
                  </button>
                </div>

                <form onSubmit={handleGrant} className="mt-6 flex flex-col gap-2 rounded-2xl bg-zinc-50 p-3 lg:flex-row">
                  <select
                    value={granteeId}
                    onChange={(e) => setGranteeId(e.target.value)}
                    aria-label="Person to give access"
                    className={`${field} min-w-0 flex-1`}
                  >
                    <option value="">Add a person…</option>
                    {employees.filter((e) => !same(e.id, ownerId)).map((e) => (
                      <option key={e.id} value={e.id}>{e.name} ({e.emailId})</option>
                    ))}
                  </select>
                  {tab === "LEADS" && (
                    <select value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Access level" className={field}>
                      {LEVELS.map((l) => (
                        <option key={l.value} value={l.value}>Can {l.label.toLowerCase()}</option>
                      ))}
                    </select>
                  )}
                  <button
                    disabled={!granteeId || busy === "grant"}
                    className="flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-40"
                  >
                    {busy === "grant" ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}
                    Grant access
                  </button>
                </form>

                {message && (
                  <div
                    role="status"
                    className={`mt-3 flex items-center justify-between rounded-xl px-4 py-2.5 text-sm ${
                      message.error ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-800"
                    }`}
                  >
                    {message.text}
                    <button onClick={() => setMessage(null)} aria-label="Dismiss"><X size={16} /></button>
                  </div>
                )}

                <ul className="mt-4 divide-y divide-zinc-100">
                  {loading && [1, 2, 3].map((i) => (
                    <li key={i} className="my-3 h-11 animate-pulse rounded-xl bg-zinc-100" />
                  ))}
                  {!loading && !grants.length && (
                    <li className="py-14 text-center text-sm text-zinc-500">
                      Only {owner.name} has these {view.noun}. Add a person above to share them.
                    </li>
                  )}
                  {grants.map((g) => {
                    const id = g.givenToEmployeeId;
                    const person = find(id);
                    const name = g.employeeName || person?.name || "Employee";
                    const date = g.createdAt && new Date(g.createdAt).toLocaleDateString();
                    return (
                      <li key={id} className="flex flex-wrap items-center gap-3 py-3">
                        <Avatar name={name} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{name}</p>
                          <p className="truncate text-xs text-zinc-500">{g.emailId || person?.emailId}</p>
                          {date && <p className="text-xs text-zinc-400">Added {date}</p>}
                        </div>
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
                          {tab === "LEADS" ? LEVELS.find((l) => l.value === g.accessLevel)?.label || g.accessLevel || "Granted" : "Full pipeline access"}
                        </span>
                        {confirmId === id ? (
                          <span className="flex gap-1 text-xs font-medium">
                            <button onClick={() => handleRevoke(id)} disabled={busy === id} className="rounded-lg bg-red-600 px-3 py-1.5 text-white disabled:opacity-50">
                              {busy === id ? "Removing…" : "Confirm remove"}
                            </button>
                            <button onClick={() => setConfirmId("")} className="rounded-lg px-3 py-1.5 text-zinc-600 hover:bg-zinc-100">Cancel</button>
                          </span>
                        ) : (
                          <button onClick={() => setConfirmId(id)} className="rounded-lg px-3 py-1.5 text-xs font-medium text-zinc-500 hover:bg-red-50 hover:text-red-700">
                            Remove
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
        <p className="mt-4 text-xs text-zinc-500">
          A grant covers all of the owner’s records in that category. Removing it ends that inherited access.
        </p>
              </>
            )}
          </main>
        </div>

      </div>
    </div>
  );
}
