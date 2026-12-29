import { useEffect, useMemo, useState } from "react";
import { Plus, Search, RefreshCw, X, Mail, Phone, MapPin, Loader2, ChevronLeft, ChevronRight, Check } from "lucide-react";
import axiosInstance from "../api/axiosInstance";

const PAGE_SIZE = 10;
const INITIAL_FORM = { name: "", phoneNumber: "", emailId: "", address: "", categoryName: "" };
const TINTS = [
  "bg-emerald-100 text-emerald-800",
  "bg-sky-100 text-sky-800",
  "bg-amber-100 text-amber-800",
  "bg-violet-100 text-violet-800",
  "bg-rose-100 text-rose-800",
];

const input =
  "w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm outline-none transition placeholder:text-zinc-400 focus:ring-4";
const ok = "border-zinc-200 focus:border-emerald-700 focus:ring-emerald-700/10";
const bad = "border-red-400 focus:ring-red-100";

const formatDate = (date) => {
  const d = new Date(date);
  return date && !Number.isNaN(d.getTime())
    ? d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : "—";
};

const getErrorMessage = (err) => {
  const data = err.response?.data;
  if (typeof data === "string" && data.trim()) return data;
  if (data?.message) return data.message;
  if (data?.error) return data.error;
  const status = err.response?.status;
  if (status === 400) return "Invalid details. Please check your input.";
  if (status === 401) return "Your session has expired. Please log in again.";
  if (status === 403) return "You don't have permission to perform this action.";
  return err.message || "Something went wrong. Please try again.";
};

function Avatar({ name = "?" }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const tint = TINTS[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % TINTS.length];
  return (
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-semibold ${tint}`}>
      {initials}
    </span>
  );
}

function Field({ label, error, required, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-zinc-700">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </span>
      {children}
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}

export default function OrganizationPage() {
  const [organizations, setOrganizations] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [adding, setAdding] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [message, setMessage] = useState(null);

  const fail = (err) => setMessage({ error: true, text: getErrorMessage(err) });

  const fetchOrganizations = async () => {
    try {
      setLoading(true);
      const { data } = await axiosInstance.get("/organization/all");
      setOrganizations(Array.isArray(data) ? data : Array.isArray(data?.content) ? data.content : []);
    } catch (err) {
      fail(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const { data } = await axiosInstance.get("/categories");
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      fail(err);
    }
  };

  useEffect(() => {
    fetchOrganizations();
    fetchCategories();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return organizations.filter(
      (o) =>
        (!filter || o.categoryName === filter) &&
        (!q || [o.name, o.emailId, o.phoneNumber, o.address, o.categoryName].some((v) => String(v || "").toLowerCase().includes(q)))
    );
  }, [organizations, search, filter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const rows = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const usedCategories = [...new Set(organizations.map((o) => o.categoryName).filter(Boolean))];

  const setField = (name, value) => {
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => ({ ...e, [name]: "" }));
  };

  const addCategory = () => {
    const name = newCategory.trim();
    if (!name) return;
    const existing = categories.find((c) => c.name.toLowerCase() === name.toLowerCase());
    // New categories are created by the backend when the organization is submitted.
    if (!existing) setCategories((c) => [...c, { id: `temporary-${Date.now()}`, name }]);
    setField("categoryName", existing ? existing.name : name);
    setAdding(false);
    setNewCategory("");
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Organization name is required.";
    if (!form.categoryName.trim()) e.categoryName = "Please select a category.";
    if (form.emailId.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.emailId.trim())) e.emailId = "Enter a valid email address.";
    if (form.phoneNumber.trim() && !/^[+]?[\d\s()-]{7,20}$/.test(form.phoneNumber.trim())) e.phoneNumber = "Enter a valid phone number.";
    setErrors(e);
    return !Object.keys(e).length;
  };

  const closeDrawer = () => {
    if (creating) return;
    setOpen(false);
    setForm(INITIAL_FORM);
    setErrors({});
    setAdding(false);
    setNewCategory("");
  };

  const openDrawer = () => {
    setMessage(null);
    setOpen(true);
    fetchCategories();
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    if (creating || !validate()) return;
    try {
      setCreating(true);
      const payload = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]));
      await axiosInstance.post("/organization/create", payload);
      setOpen(false);
      setForm(INITIAL_FORM);
      setAdding(false);
      await Promise.all([fetchOrganizations(), fetchCategories()]);
      setPage(0);
      setMessage({ text: "Organization created successfully." });
    } catch (err) {
      fail(err);
    } finally {
      setCreating(false);
    }
  };

  const chip = (active) =>
    `shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
      active ? "bg-emerald-800 text-white" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
    }`;

  return (
    <div className="min-h-[calc(100vh-4rem)] w-full bg-white px-4 py-5 text-zinc-900 md:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={17} className="absolute left-3.5 top-3 text-zinc-400" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
            placeholder={`Search ${organizations.length || ""} organizations`}
            aria-label="Search organizations"
            className={`${input} ${ok} pl-10`}
          />
        </div>
        <button
          onClick={() => { fetchOrganizations(); fetchCategories(); }}
          aria-label="Refresh"
          className="hidden rounded-xl p-2.5 text-zinc-500 hover:bg-zinc-100 sm:block"
        >
          <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
        </button>
        <button
          onClick={openDrawer}
          className="flex items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-900"
        >
          <Plus size={17} /> Add organization
        </button>
      </div>

      <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
        <button onClick={() => { setFilter(""); setPage(0); }} className={chip(!filter)}>All</button>
        {usedCategories.map((c) => (
          <button key={c} onClick={() => { setFilter(c); setPage(0); }} className={chip(filter === c)}>{c}</button>
        ))}
      </div>

      {message && (
        <div
          role="status"
          className={`mt-4 flex items-center justify-between rounded-xl px-4 py-2.5 text-sm ${
            message.error ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-800"
          }`}
        >
          {message.text}
          <button onClick={() => setMessage(null)} aria-label="Dismiss"><X size={16} /></button>
        </div>
      )}

      <div className="mt-5 hidden grid-cols-[1.4fr_1.3fr_1.3fr_7rem] gap-4 px-3 pb-2 text-xs font-medium uppercase tracking-wide text-zinc-400 md:grid">
        <span>Organization</span><span>Contact</span><span>Address</span><span>Created</span>
      </div>

      <ul className="divide-y divide-zinc-100 border-t border-zinc-100">
        {loading && [1, 2, 3, 4].map((i) => <li key={i} className="my-3 h-14 animate-pulse rounded-xl bg-zinc-100" />)}
        {!loading && !rows.length && (
          <li className="py-20 text-center text-sm text-zinc-500">
            {search || filter ? "No organizations match your search." : "No organizations yet. Add your first one to get started."}
          </li>
        )}
        {!loading &&
          rows.map((o) => (
            <li key={o.id} className="grid gap-3 rounded-xl px-3 py-4 hover:bg-zinc-50 md:grid-cols-[1.4fr_1.3fr_1.3fr_7rem] md:items-center md:gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={o.name} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{o.name || "Unnamed organization"}</p>
                  <span className="mt-0.5 inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                    {o.categoryName || "Uncategorized"}
                  </span>
                </div>
              </div>
              <div className="min-w-0 space-y-1 text-xs text-zinc-600">
                {o.emailId && <p className="flex items-center gap-2 truncate"><Mail size={13} className="shrink-0 text-zinc-400" />{o.emailId}</p>}
                {o.phoneNumber && <p className="flex items-center gap-2"><Phone size={13} className="shrink-0 text-zinc-400" />{o.phoneNumber}</p>}
                {!o.emailId && !o.phoneNumber && <p className="text-zinc-400">No contact information</p>}
              </div>
              <p className="flex items-start gap-2 text-xs text-zinc-600">
                <MapPin size={13} className="mt-0.5 shrink-0 text-zinc-400" />
                {o.address || "—"}
              </p>
              <p className="text-xs text-zinc-500">{formatDate(o.createdAt)}</p>
            </li>
          ))}
      </ul>

      {!loading && filtered.length > 0 && (
        <div className="mt-4 flex items-center justify-between text-xs text-zinc-500">
          <span>
            {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, filtered.length)} of {filtered.length}
          </span>
          <div className="flex items-center gap-1">
            <button disabled={page === 0} onClick={() => setPage((p) => p - 1)} aria-label="Previous page" className="rounded-lg p-2 hover:bg-zinc-100 disabled:opacity-30">
              <ChevronLeft size={17} />
            </button>
            <span className="px-2">Page {page + 1} of {totalPages}</span>
            <button disabled={page >= totalPages - 1} onClick={() => setPage((p) => p + 1)} aria-label="Next page" className="rounded-lg p-2 hover:bg-zinc-100 disabled:opacity-30">
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-zinc-900/40" onMouseDown={(e) => e.target === e.currentTarget && closeDrawer()}>
          <form onSubmit={handleCreate} noValidate className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">New organization</h2>
                <p className="text-sm text-zinc-500">Add an organization and its contact details.</p>
              </div>
              <button type="button" onClick={closeDrawer} aria-label="Close" className="rounded-full p-2 text-zinc-500 hover:bg-zinc-100">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <Field label="Name" required error={errors.name}>
                <input autoFocus value={form.name} onChange={(e) => setField("name", e.target.value)} placeholder="Acme Industries" className={`${input} ${errors.name ? bad : ok}`} />
              </Field>

              <div>
                <span className="mb-1.5 block text-sm font-medium text-zinc-700">Category<span className="ml-0.5 text-red-500">*</span></span>
                <div className="flex flex-wrap gap-2">
                  {categories.map((c) => (
                    <button key={c.id} type="button" aria-pressed={form.categoryName === c.name} onClick={() => setField("categoryName", c.name)} className={chip(form.categoryName === c.name)}>
                      {form.categoryName === c.name && <Check size={14} className="mr-1 inline" />}
                      {c.name}
                    </button>
                  ))}
                  <button type="button" onClick={() => setAdding(true)} className="rounded-full border border-dashed border-zinc-300 px-3.5 py-1.5 text-sm font-medium text-zinc-600 hover:border-emerald-700 hover:text-emerald-800">
                    + New
                  </button>
                </div>
                {adding && (
                  <div className="mt-3 flex gap-2">
                    <input
                      autoFocus
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCategory(); } }}
                      placeholder="Category name"
                      className={`${input} ${ok}`}
                    />
                    <button type="button" onClick={addCategory} className="rounded-xl bg-emerald-800 px-4 text-sm font-medium text-white hover:bg-emerald-900">Add</button>
                    <button type="button" onClick={() => { setAdding(false); setNewCategory(""); }} aria-label="Cancel" className="rounded-xl px-2 text-zinc-500 hover:bg-zinc-100"><X size={16} /></button>
                  </div>
                )}
                {errors.categoryName && <span className="mt-1 block text-xs text-red-600">{errors.categoryName}</span>}
              </div>

              <Field label="Email" error={errors.emailId}>
                <input type="email" value={form.emailId} onChange={(e) => setField("emailId", e.target.value)} placeholder="hello@acme.com" className={`${input} ${errors.emailId ? bad : ok}`} />
              </Field>
              <Field label="Phone" error={errors.phoneNumber}>
                <input value={form.phoneNumber} onChange={(e) => setField("phoneNumber", e.target.value)} placeholder="+91 98765 43210" className={`${input} ${errors.phoneNumber ? bad : ok}`} />
              </Field>
              <Field label="Address">
                <textarea rows={3} value={form.address} onChange={(e) => setField("address", e.target.value)} placeholder="Street, city, state, PIN" className={`${input} ${ok} resize-none`} />
              </Field>
            </div>

            <div className="flex justify-end gap-2 border-t border-zinc-100 px-6 py-4">
              <button type="button" onClick={closeDrawer} disabled={creating} className="rounded-xl px-4 py-2.5 text-sm font-medium text-zinc-600 hover:bg-zinc-100 disabled:opacity-50">
                Cancel
              </button>
              <button disabled={creating} className="flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-60">
                {creating && <Loader2 size={16} className="animate-spin" />}
                {creating ? "Creating…" : "Create organization"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
