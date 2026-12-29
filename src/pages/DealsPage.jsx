import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import {
  Plus,
  Search,
  RefreshCw,
  Building2,
  ChevronDown,
  X,
  Loader2,
  AlertCircle,
  CheckCircle2,
  CalendarDays,
  Layers3,
  Workflow,
  IndianRupee,
  Briefcase,
  Handshake,
  Phone,
  Clock,
  Check,
  Users,
  Mail,
  ListChecks,
  MessageSquare,
  UserPlus,
  Trash2,
} from "lucide-react";

import axiosInstance from "../api/axiosInstance";
import CreateLeadModal from "../models/CreateLeadModal"; // adjust the path to where yours lives

/* ------------------------------------------------------------------
   BACKEND ENDPOINTS
   The board (pipeline + stages + deals + activities) now comes from
   ONE endpoint. createDeal / moveDeal are still assumptions - rename
   them to match your API.
------------------------------------------------------------------- */
const API = {
  pipelines: "/allpipelines",
  organizations: "/organization/all",
  board: (pipelineId) => `/deals/pipeline/${pipelineId}`, // GET -> PipelineBoardResponse
  createPipeline: "/createpipeline",
  createStage: "/createStage",
  createDeal: "/deals/create", //                   POST -> create a deal (adjust if your controller prefix differs)
  leads: "/Leads/list?page=0&size=200", //          GET  -> page of leads
  moveDeal: (dealId) => `/deals/${dealId}`, //  PUT  -> { stageId }
  patchActivity: (activityId) => `/activity/${activityId}`, // PATCH -> update activity
};

const CURRENCY = "INR";
const LOCALE = "en-IN";

const INITIAL_PIPELINE_FORM = { name: "", organizationId: "" };
const INITIAL_STAGE_FORM = { name: "", position: 0 };
const INITIAL_DEAL_FORM = {
  name: "",
  dealValue: "",
  budget: "",
  expectedClosingDate: "",
  stageId: "",
  rating: 0,
  leadId: "",
  phoneNumber: "",
  emailId: "",
  instagramId: "",
  linkedinId: "",
  twitterId: "",
  address: "",
  notes: "",
  customFields: [], // [{ key, value }]
  deliverables: [], // [{ key, value }]  value = datetime-local string
};

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20";

/* ------------------------------ helpers ------------------------------ */

const toList = (data) =>
  Array.isArray(data) ? data : Array.isArray(data?.content) ? data.content : [];

const getErrorMessage = (err) => {
  const data = err.response?.data;
  if (typeof data === "string" && data.trim()) return data;
  if (data?.message) return data.message;
  if (data?.error) return data.error;
  return err.message || "Something went wrong.";
};

const formatMoney = (amount) =>
  new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: CURRENCY,
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString(LOCALE, { day: "numeric", month: "short" })
    : "";

const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString(LOCALE, {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : "";

// A date-only value (e.g. "2026-12-31") is overdue after the end of that day.
const isOverdue = (value) => {
  if (!value) return false;
  const due = new Date(value);
  due.setHours(23, 59, 59, 999);
  return due < new Date();
};

const sumValues = (deals) =>
  deals.reduce((sum, deal) => sum + (Number(deal.dealValue) || 0), 0);

// The earliest activity that is still pending.
const nextActivity = (activities = []) =>
  activities
    .filter((a) => a.activityStatus === "PENDING" && a.assignAt)
    .sort((a, b) => new Date(a.assignAt) - new Date(b.assignAt))[0];

const humanize = (value = "") =>
  value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();

const startOfDay = (value) => {
  const d = new Date(value);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

// delayed (before today) | today | upcoming (after today)
const activityTone = (assignAt) => {
  const day = startOfDay(assignAt);
  const today = startOfDay(new Date());
  if (day < today) return "delayed";
  if (day === today) return "today";
  return "upcoming";
};

const DONE_STATUS = "COMPLETED"; // value your backend uses for a finished activity

// grey = upcoming, green = today, red = delayed
const ACTIVITY_TONE = {
  delayed: {
    label: "Delayed",
    square: "bg-red-100 text-red-600 hover:bg-red-200",
    ring: "ring-red-500",
    badge: "bg-red-100 text-red-700",
  },
  today: {
    label: "Today",
    square: "bg-emerald-100 text-emerald-700 hover:bg-emerald-200",
    ring: "ring-emerald-500",
    badge: "bg-emerald-100 text-emerald-800",
  },
  upcoming: {
    label: "Upcoming",
    square: "bg-slate-100 text-slate-500 hover:bg-slate-200",
    ring: "ring-slate-400",
    badge: "bg-slate-200 text-slate-600",
  },
};

const isPending = (activity) => activity.activityStatus === "PENDING";

const activityMeta = (activity) =>
  isPending(activity) && activity.assignAt
    ? ACTIVITY_TONE[activityTone(activity.assignAt)]
    : isPending(activity)
    ? ACTIVITY_TONE.upcoming
    : {
        label: humanize(activity.activityStatus || "Unknown"),
        square: "bg-slate-50 text-slate-400 hover:bg-slate-100",
        ring: "ring-slate-300",
        badge: "bg-slate-100 text-slate-500",
      };

// Pending first (soonest first), then everything else.
const sortActivities = (activities = []) =>
  [...activities].sort((a, b) => {
    if (isPending(a) !== isPending(b)) return isPending(a) ? -1 : 1;
    return new Date(a.assignAt || 0) - new Date(b.assignAt || 0);
  });

const ACTIVITY_ICONS = {
  CALL: Phone,
  MEETING: Users,
  EMAIL: Mail,
  TASK: ListChecks,
  MESSAGE: MessageSquare,
  SMS: MessageSquare,
  WHATSAPP: MessageSquare,
};

// Heat: hot (red) | warm (amber) | cold (sky) | none (grey).
// `rating` can be a number 1-5 or a word like HOT / WARM / COLD.
const HEAT = {
  hot: { label: "Hot", wave: "text-red-500", intensity: 1, badge: "bg-red-50 text-red-700" },
  warm: { label: "Warm", wave: "text-amber-400", intensity: 0.9, badge: "bg-amber-50 text-amber-700" },
  cold: { label: "Cold", wave: "text-sky-400", intensity: 0.8, badge: "bg-sky-50 text-sky-700" },
  none: { label: "", wave: "text-slate-300", intensity: 0.6, badge: "" },
};

const getHeat = (rating) => {
  if (rating === null || rating === undefined || rating === "") return { ...HEAT.none, stars: 0 };

  const n = Number(rating);
  if (Number.isFinite(n)) {
    const stars = Math.min(5, Math.max(0, Math.round(n)));
    const level = stars >= 4 ? "hot" : stars === 3 ? "warm" : stars >= 1 ? "cold" : "none";
    return { ...HEAT[level], stars };
  }

  const word = String(rating).toUpperCase();
  const level = ["HOT", "HIGH"].includes(word)
    ? "hot"
    : ["WARM", "MEDIUM"].includes(word)
    ? "warm"
    : ["COLD", "LOW"].includes(word)
    ? "cold"
    : "none";
  return { ...HEAT[level], stars: 0 };
};

const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "?";

/* ------------------------------ small UI ------------------------------ */

function Modal({ title, subtitle, onClose, onSubmit, submitLabel, busy, disabled, size = "md", children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div
        className={`flex max-h-[90vh] w-full flex-col rounded-xl bg-white shadow-xl ${
          size === "lg" ? "max-w-2xl" : "max-w-md"
        }`}
      >
        <div className="flex shrink-0 items-start justify-between border-b border-slate-200 p-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            disabled={busy}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="space-y-4 overflow-y-auto p-5">{children}</div>

          <div className="flex shrink-0 justify-end gap-2 border-t border-slate-200 bg-slate-50 p-4">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || disabled}
              className="flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {busy && <Loader2 size={15} className="animate-spin" />}
              {submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ label, hint, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

// Heat wave: bands that grow out of the card's left edge, bulge outward with a
// gentle ripple, and settle back into the card at the top and bottom corners.
const WAVE_CARD_EDGE = 12; // px of the wave box that sits left of the card (pl-3)
const WAVE_BANDS = [
  { reach: 10, amp: 1.3, phase: 0, opacity: 0.25 },
  { reach: 6.5, amp: 1.1, phase: 0.6, opacity: 0.5 },
  { reach: 3.2, amp: 0.8, phase: 1.2, opacity: 0.9 },
];

const buildWavePath = ({ reach, amp, phase }) => {
  const steps = 48;
  const points = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    // 0 at both ends, so the wave meets the card there; rises quickly in between
    const envelope = Math.pow(Math.sin(Math.PI * t), 0.5);
    const distance = (reach + amp * Math.sin(t * Math.PI * 4 + phase)) * envelope;
    points.push(`${(WAVE_CARD_EDGE - distance).toFixed(2)} ${(t * 100).toFixed(2)}`);
  }
  return `M${points.join(" L")} L20 100 L20 0 Z`;
};

const WAVE_PATHS = WAVE_BANDS.map((band) => ({ ...band, d: buildWavePath(band) }));

function HeatWave({ heat }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 100"
      preserveAspectRatio="none"
      className={`pointer-events-none absolute inset-y-0 left-0 h-full w-5 ${heat.wave}`}
      style={{ opacity: heat.intensity }}
    >
      {WAVE_PATHS.map((band) => (
        <path key={band.reach} d={band.d} fill="currentColor" fillOpacity={band.opacity} />
      ))}
    </svg>
  );
}

function ActivityIcon({ type, done, size = 14 }) {
  const Icon = done ? Check : ACTIVITY_ICONS[String(type || "").toUpperCase()] || Clock;
  return <Icon size={size} />;
}

// Dropdown that opens inside the card.
function ActivityPanel({ activity, deal, busy, onDone }) {
  const meta = activityMeta(activity);
  const pending = isPending(activity);

  return (
    <div
      className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-slate-900">
          {humanize(activity.activityTypeName)}
        </span>
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.badge}`}>
          {meta.label}
        </span>
      </div>

      <dl className="mt-2 space-y-1 text-slate-600">
        <div className="flex gap-2">
          <dt className="w-16 shrink-0 text-slate-400">Scheduled</dt>
          <dd className="font-medium text-slate-800">
            {activity.assignAt
              ? new Date(activity.assignAt).toLocaleString(LOCALE, {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })
              : "Not scheduled"}
          </dd>
        </div>
        {deal.leadName && (
          <div className="flex gap-2">
            <dt className="w-16 shrink-0 text-slate-400">Lead</dt>
            <dd className="font-medium text-slate-800">{deal.leadName}</dd>
          </div>
        )}
        {deal.phoneNumber && (
          <div className="flex gap-2">
            <dt className="w-16 shrink-0 text-slate-400">Phone</dt>
            <dd className="font-medium text-slate-800">{deal.phoneNumber}</dd>
          </div>
        )}
        <div className="flex gap-2">
          <dt className="w-16 shrink-0 text-slate-400">Status</dt>
          <dd className="font-medium text-slate-800">{humanize(activity.activityStatus || "")}</dd>
        </div>
      </dl>

      {pending && (
        <button
          type="button"
          onClick={onDone}
          disabled={busy}
          className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-md bg-emerald-700 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {busy ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
          Mark as done
        </button>
      )}
    </div>
  );
}

/* ------------------------- deal form helpers ------------------------- */

// First non-empty value among several possible field names.
const pick = (obj, keys) => {
  for (const key of keys) {
    const value = obj?.[key];
    if (value !== undefined && value !== null && String(value).trim() !== "") return String(value);
  }
  return "";
};

const leadLabel = (lead) =>
  pick(lead, ["name", "fullName", "leadName"]) ||
  [lead?.firstName, lead?.lastName].filter(Boolean).join(" ") ||
  pick(lead, ["companyName", "emailId", "email", "phoneNumber", "phone"]) ||
  "Unnamed lead";

const leadSubline = (lead) =>
  [pick(lead, ["phoneNumber", "phone", "mobile"]), pick(lead, ["emailId", "email"])]
    .filter(Boolean)
    .join("  |  ");

// The lead fields that have a matching field on the deal.
const leadToDealFields = (lead) =>
  Object.fromEntries(
    Object.entries({
      phoneNumber: pick(lead, ["phoneNumber", "phone", "mobile", "mobileNumber"]),
      emailId: pick(lead, ["emailId", "email"]),
      instagramId: pick(lead, ["instagramId", "instagram"]),
      linkedinId: pick(lead, ["linkedinId", "linkedin"]),
      twitterId: pick(lead, ["twitterId", "twitter"]),
      address: pick(lead, ["address"]),
    }).filter(([, value]) => value)
  );

const text = (value) => (value && String(value).trim()) || null;
const num = (value) => (value === "" || value === null || value === undefined ? null : Number(value));

// [{key, value}] -> { key: value }. Returns null if two rows share a key.
const rowsToMap = (rows, transform = (v) => v) => {
  const map = {};
  for (const row of rows) {
    const key = row.key.trim();
    const value = String(row.value ?? "").trim();
    if (!key || !value) continue;
    if (key in map) return null;
    map[key] = transform(value);
  }
  return map;
};

// <input type="datetime-local"> gives "2026-12-10T10:30"; Java wants seconds too.
const toDateTime = (value) => (value.length === 16 ? `${value}:00` : value);

function LeadPicker({ leads, loading, selected, onSelect, onClear, onCreate }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? leads.filter((lead) =>
          [leadLabel(lead), leadSubline(lead)].some((v) => v.toLowerCase().includes(q))
        )
      : leads;
    return list.slice(0, 8);
  }, [leads, query]);

  if (selected) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-emerald-900">{leadLabel(selected)}</p>
          {leadSubline(selected) && (
            <p className="truncate text-xs text-emerald-800/80">{leadSubline(selected)}</p>
          )}
        </div>
        <button
          type="button"
          onClick={onClear}
          className="shrink-0 text-xs font-medium text-emerald-800 hover:text-emerald-950"
        >
          Change
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        placeholder="Search leads by name, phone or email"
        className={inputClass}
      />

      {open && (
        <div className="absolute z-10 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
          {loading && <p className="px-3 py-2 text-sm text-slate-500">Loading leads...</p>}
          {!loading && matches.length === 0 && (
            <p className="px-3 py-2 text-sm text-slate-500">No matching leads</p>
          )}
          {matches.map((lead) => (
            <button
              type="button"
              key={lead.id}
              onMouseDown={(e) => {
                e.preventDefault();
                onSelect(lead.id);
                setQuery("");
                setOpen(false);
              }}
              className="block w-full px-3 py-2 text-left hover:bg-slate-50"
            >
              <span className="block truncate text-sm font-medium text-slate-900">
                {leadLabel(lead)}
              </span>
              {leadSubline(lead) && (
                <span className="block truncate text-xs text-slate-500">{leadSubline(lead)}</span>
              )}
            </button>
          ))}
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              setOpen(false);
              onCreate();
            }}
            className="flex w-full items-center gap-2 border-t border-slate-200 px-3 py-2.5 text-sm font-medium text-emerald-700 hover:bg-slate-50"
          >
            <UserPlus size={15} />
            Create new lead
          </button>
        </div>
      )}
    </div>
  );
}

function RatingPicker({ value, onChange }) {
  return (
    <div className="flex gap-1.5">
      {[0, 1, 2, 3, 4, 5].map((n) => (
        <button
          type="button"
          key={n}
          aria-pressed={value === n}
          onClick={() => onChange(n)}
          className={`h-9 flex-1 rounded-lg border text-sm font-medium transition-colors ${
            value === n
              ? "border-emerald-700 bg-emerald-700 text-white"
              : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          {n === 0 ? "None" : n}
        </button>
      ))}
    </div>
  );
}

// Editable list of name/value rows (used for custom fields and deliverables).
function PairRows({ label, hint, rows, onChange, valueType = "text", keyPlaceholder, valuePlaceholder, addLabel }) {
  const update = (index, patch) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-sm font-medium text-slate-700">{label}</span>
          {hint && <span className="block text-xs text-slate-500">{hint}</span>}
        </div>
        <button
          type="button"
          onClick={() => onChange([...rows, { key: "", value: "" }])}
          className="flex shrink-0 items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-900"
        >
          <Plus size={13} />
          {addLabel}
        </button>
      </div>

      {rows.map((row, i) => (
        <div key={i} className="flex items-center gap-2">
          <input
            value={row.key}
            onChange={(e) => update(i, { key: e.target.value })}
            placeholder={keyPlaceholder}
            className={`${inputClass} min-w-0`}
          />
          <input
            type={valueType}
            value={row.value}
            onChange={(e) => update(i, { value: e.target.value })}
            placeholder={valuePlaceholder}
            className={`${inputClass} min-w-0`}
          />
          <button
            type="button"
            aria-label="Remove"
            onClick={() => onChange(rows.filter((_, idx) => idx !== i))}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-red-600"
          >
            <Trash2 size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------ page ------------------------------ */

export default function DealsPage() {
  const navigate = useNavigate();

  // Data
  const [pipelines, setPipelines] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  // board = the PipelineBoardResponse from /deals/pipeline/{id}
  const [board, setBoard] = useState(null);

  // Selection
  const [selectedPipeline, setSelectedPipeline] = useState("");

  // Loading
  const [loading, setLoading] = useState(true);
  const [boardLoading, setBoardLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Modal: null | "pipeline" | "stage" | "deal"
  const [modal, setModal] = useState(null);
  const [pipelineForm, setPipelineForm] = useState(INITIAL_PIPELINE_FORM);
  const [stageForm, setStageForm] = useState(INITIAL_STAGE_FORM);
  const [dealForm, setDealForm] = useState(INITIAL_DEAL_FORM);

  // Drag and drop
  const [draggingId, setDraggingId] = useState(null);
  const [dropStageId, setDropStageId] = useState(null);

  // Activity dropdown inside a card: { dealId, activityId } | null
  const [openActivity, setOpenActivity] = useState(null);
  const [completingId, setCompletingId] = useState(null);
  const [expandedDeals, setExpandedDeals] = useState({}); // { [dealId]: true } = full activity list open

  // Leads for the deal form
  const [leads, setLeads] = useState([]);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [leadModal, setLeadModal] = useState(false);

  // Search and messages
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Ignore responses from a pipeline the user has already switched away from.
  const boardRequestId = useRef(0);

  /* ----------------------------- fetching ----------------------------- */

  const fetchPipelines = async () => {
    try {
      const { data } = await axiosInstance.get(API.pipelines);
      const list = toList(data);
      setPipelines(list);
      return list;
    } catch (err) {
      console.error("Pipeline fetch error:", err);
      setError(getErrorMessage(err));
      return [];
    }
  };

  const fetchOrganizations = async () => {
    try {
      const { data } = await axiosInstance.get(API.organizations);
      setOrganizations(toList(data));
    } catch (err) {
      console.error("Organization fetch error:", err);
      setError(getErrorMessage(err));
    }
  };

  // One request returns the pipeline, its stages, deals and activities.
  const fetchBoard = async (pipelineId) => {
    const requestId = ++boardRequestId.current;

    if (!pipelineId) {
      setBoard(null);
      return;
    }

    setBoardLoading(true);
    setError("");

    try {
      const { data } = await axiosInstance.get(API.board(pipelineId));
      if (requestId !== boardRequestId.current) return;

      const stage = [...(data?.stage || [])]
        .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
        .map((s) => ({ ...s, deals: s.deals || [] }));

      setBoard({ ...data, stage });
    } catch (err) {
      if (requestId !== boardRequestId.current) return;
      console.error("Board fetch error:", err);
      setError(getErrorMessage(err));
      setBoard(null);
    } finally {
      if (requestId === boardRequestId.current) setBoardLoading(false);
    }
  };

  const fetchLeads = async () => {
    setLeadsLoading(true);
    try {
      const { data } = await axiosInstance.get(API.leads);
      const list = toList(data);
      setLeads(list);
      return list;
    } catch (err) {
      console.error("Lead fetch error:", err);
      setError(getErrorMessage(err));
      return [];
    } finally {
      setLeadsLoading(false);
    }
  };

  useEffect(() => {
    const initialize = async () => {
      setLoading(true);
      const [list] = await Promise.all([fetchPipelines(), fetchOrganizations()]);
      if (list.length > 0) setSelectedPipeline(list[0].id);
      setLoading(false);
    };
    initialize();
  }, []);

  useEffect(() => {
    fetchBoard(selectedPipeline);
  }, [selectedPipeline]);

  /* ----------------------------- derived ----------------------------- */

  const currentPipeline = useMemo(
    () => pipelines.find((p) => p.id === selectedPipeline),
    [pipelines, selectedPipeline]
  );

  const stages = board?.stage || [];
  const selectedLead = leads.find((l) => l.id === dealForm.leadId);

  const organizationName =
    board?.organizationName ||
    currentPipeline?.organizationName ||
    organizations.find((org) => org.id === currentPipeline?.organizationId)?.name ||
    "";

  const allDeals = useMemo(() => stages.flatMap((s) => s.deals), [stages]);

  // Totals are recomputed locally so they stay correct after a drag and drop.
  const totalCount = allDeals.length;
  const totalValue = useMemo(() => sumValues(allDeals), [allDeals]);

  const query = search.trim().toLowerCase();
  const matchesSearch = (deal) =>
    !query ||
    [deal.name, deal.leadName, deal.phoneNumber].some((v) =>
      String(v || "").toLowerCase().includes(query)
    );

  /* ----------------------------- actions ----------------------------- */

  const closeModal = () => setModal(null);

  const openDealModal = (stageId) => {
    setError("");
    setDealForm({ ...INITIAL_DEAL_FORM, stageId: stageId || stages[0]?.stageId || "" });
    setModal("deal");
    fetchLeads();
  };

  const openStageModal = () => {
    setError("");
    setStageForm({ ...INITIAL_STAGE_FORM, position: stages.length });
    setModal("stage");
  };

  const handleCreatePipeline = async (e) => {
    e.preventDefault();
    if (!pipelineForm.name.trim()) return setError("Pipeline name is required.");
    if (!pipelineForm.organizationId) return setError("Select an organization.");

    try {
      setSaving(true);
      setError("");

      const payload = {
        name: pipelineForm.name.trim(),
        organizationId: pipelineForm.organizationId,
      };
      await axiosInstance.post(API.createPipeline, payload);

      const updated = await fetchPipelines();
      const created = updated.find(
        (p) =>
          p.name?.trim().toLowerCase() === payload.name.toLowerCase() &&
          p.organizationId === payload.organizationId
      );
      if (created) setSelectedPipeline(created.id);

      setPipelineForm(INITIAL_PIPELINE_FORM);
      closeModal();
      setSuccess("Pipeline created.");
    } catch (err) {
      console.error("Create pipeline error:", err);
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleCreateStage = async (e) => {
    e.preventDefault();
    if (!stageForm.name.trim()) return setError("Stage name is required.");

    try {
      setSaving(true);
      setError("");

      await axiosInstance.post(API.createStage, {
        pipelineId: selectedPipeline,
        name: stageForm.name.trim(),
        position: Number(stageForm.position),
      });

      await fetchBoard(selectedPipeline);
      closeModal();
      setSuccess("Stage added.");
    } catch (err) {
      console.error("Create stage error:", err);
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleCreateDeal = async (e) => {
    e.preventDefault();
    if (!dealForm.name.trim()) return setError("Deal name is required.");
    if (!dealForm.stageId) return setError("Choose a stage.");

    const customFields = rowsToMap(dealForm.customFields);
    if (customFields === null) return setError("Custom field names must be unique.");

    const deliverableFields = rowsToMap(dealForm.deliverables, toDateTime);
    if (deliverableFields === null) return setError("Deliverable names must be unique.");

    try {
      setSaving(true);
      setError("");

      await axiosInstance.post(API.createDeal, {
        name: dealForm.name.trim(),
        dealValue: num(dealForm.dealValue),
        budget: num(dealForm.budget),
        expectedClosingDate: dealForm.expectedClosingDate || null,
        rating: dealForm.rating > 0 ? dealForm.rating : null,

        leadId: dealForm.leadId || null,
        pipelineId: selectedPipeline,
        stageId: dealForm.stageId,
        organizationId: board?.organizationId || currentPipeline?.organizationId || null,
        ownerId: board?.ownerId || null,

        phoneNumber: text(dealForm.phoneNumber),
        emailId: text(dealForm.emailId),
        instagramId: text(dealForm.instagramId),
        linkedinId: text(dealForm.linkedinId),
        twitterId: text(dealForm.twitterId),
        address: text(dealForm.address),
        notes: text(dealForm.notes),

        customFields: Object.keys(customFields).length ? customFields : null,
        deliverableFields: Object.keys(deliverableFields).length ? deliverableFields : null,
      });

      await fetchBoard(selectedPipeline);
      closeModal();
      setSuccess("Deal added.");
    } catch (err) {
      console.error("Create deal error:", err);
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Choosing a lead copies its matching details into the deal form.
  const selectLead = (leadId, source = leads) => {
    const lead = source.find((l) => l.id === leadId);
    if (!lead) return;
    setDealForm((f) => ({
      ...f,
      leadId,
      name: f.name.trim() ? f.name : leadLabel(lead),
      ...leadToDealFields(lead),
    }));
  };

  // After a new lead is created from inside the deal form: reload and select it.
  const handleLeadCreated = async (created) => {
    const knownIds = new Set(leads.map((l) => l.id));
    const list = await fetchLeads();
    const newLead =
      (created?.id && list.find((l) => l.id === created.id)) ||
      list.find((l) => !knownIds.has(l.id));
    if (newLead) selectLead(newLead.id, list);
    setLeadModal(false);
  };

  // Move a deal to another stage. Updates the UI first, reverts if the API fails.
  const moveDeal = async (dealId, targetStageId) => {
    const fromStage = stages.find((s) => s.deals.some((d) => String(d.id) === String(dealId)));
    if (!fromStage || fromStage.stageId === targetStageId) return;

    const deal = fromStage.deals.find((d) => String(d.id) === String(dealId));
    const previous = board;

    setBoard((b) => ({
      ...b,
      stage: b.stage.map((s) => {
        if (s.stageId === fromStage.stageId) {
          return { ...s, deals: s.deals.filter((d) => d.id !== deal.id) };
        }
        if (s.stageId === targetStageId) {
          return { ...s, deals: [deal, ...s.deals] };
        }
        return s;
      }),
    }));

    try {
      await axiosInstance.patch(API.moveDeal(deal.id), { stageId: targetStageId });
    } catch (err) {
      console.error("Move deal error:", err);
      setBoard(previous);
      setError(getErrorMessage(err));
    }
  };

  // Mark an activity as done. Updates the UI first, reverts if the API fails.
  const markActivityDone = async (activityId) => {
    const previous = board;
    setCompletingId(activityId);

    setBoard((b) => ({
      ...b,
      stage: b.stage.map((s) => ({
        ...s,
        deals: s.deals.map((d) => ({
          ...d,
          activities: (d.activities || []).map((a) =>
            a.id === activityId ? { ...a, activityStatus: DONE_STATUS } : a
          ),
        })),
      })),
    }));

    try {
      await axiosInstance.patch(API.patchActivity(activityId), {
        activityStatus: DONE_STATUS,
      });
      setSuccess("Activity marked as done.");
    } catch (err) {
      console.error("Complete activity error:", err);
      setBoard(previous);
      setError(getErrorMessage(err));
    } finally {
      setCompletingId(null);
    }
  };

  const refreshPage = async () => {
    setError("");
    const updated = await fetchPipelines();
    await fetchOrganizations();
    if (selectedPipeline) await fetchBoard(selectedPipeline);
    else if (updated.length > 0) setSelectedPipeline(updated[0].id);
  };

  /* ------------------------------- UI ------------------------------- */

  return (
    <div className="flex min-h-screen flex-col bg-[#EDF3EE] text-slate-900">
      <div className="mx-auto flex w-full max-w-[1800px] flex-1 flex-col px-4 py-6 md:px-8">
        {/* HEADER: the selected pipeline is the page title */}
        <div className="mb-8 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="min-w-0">
            <div className="relative inline-flex max-w-full items-center">
              <select
                value={selectedPipeline}
                onChange={(e) => setSelectedPipeline(e.target.value)}
                disabled={loading || pipelines.length === 0}
                aria-label="Select pipeline"
                className="max-w-full cursor-pointer appearance-none truncate bg-transparent py-1 pr-8 text-2xl font-semibold tracking-tight text-slate-900 outline-none focus-visible:underline"
              >
                {pipelines.length === 0 && <option value="">No pipelines</option>}
                {pipelines.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={20}
                className="pointer-events-none absolute right-0 text-slate-500"
              />
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-slate-500">
              {organizationName && (
                <span className="flex items-center gap-1.5">
                  <Building2 size={14} />
                  {organizationName}
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <Briefcase size={14} />
                Open deals
                <b className="font-semibold text-slate-900">{totalCount}</b>
              </span>
              <span className="flex items-center gap-1.5">
                <IndianRupee size={14} />
                Pipeline value
                <b className="font-semibold text-slate-900">{formatMoney(totalValue)}</b>
              </span>
              <button
                onClick={() => {
                  setError("");
                  setModal("pipeline");
                }}
                className="font-medium text-emerald-700 hover:text-emerald-900"
              >
                + New pipeline
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search
                size={17}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search deals or contacts"
                aria-label="Search deals or contacts"
                className="h-11 w-72 rounded-full border border-slate-200 bg-white pl-11 pr-10 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:w-80 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <button
              onClick={refreshPage}
              disabled={loading || boardLoading}
              title="Refresh"
              aria-label="Refresh"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={17} className={loading || boardLoading ? "animate-spin" : ""} />
            </button>

            <button
              onClick={() => openDealModal()}
              disabled={!currentPipeline || stages.length === 0}
              title="Add deal"
              aria-label="Add deal"
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-50"
            >
              <Handshake size={21} />
            </button>
          </div>
        </div>

        {/* ALERTS */}
        {error && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span className="flex items-center gap-2">
              <AlertCircle size={17} />
              {error}
            </span>
            <button onClick={() => setError("")}>
              <X size={16} />
            </button>
          </div>
        )}
        {success && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <span className="flex items-center gap-2">
              <CheckCircle2 size={17} />
              {success}
            </span>
            <button onClick={() => setSuccess("")}>
              <X size={16} />
            </button>
          </div>
        )}

        {/* BOARD */}
        {loading || boardLoading ? (
          <div className="flex min-h-[360px] items-center justify-center rounded-xl border border-slate-200 bg-white">
            <Loader2 size={26} className="animate-spin text-emerald-700" />
          </div>
        ) : !currentPipeline ? (
          <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-5 text-center">
            <Workflow size={32} className="mb-3 text-slate-400" />
            <h2 className="text-base font-semibold">Create your first pipeline</h2>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              A pipeline holds the stages your deals move through, from first contact to close.
            </p>
            <button
              onClick={() => setModal("pipeline")}
              className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              <Plus size={16} />
              Create pipeline
            </button>
          </div>
        ) : stages.length === 0 ? (
          <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-5 text-center">
            <Layers3 size={32} className="mb-3 text-slate-400" />
            <h2 className="text-base font-semibold">Add the first stage</h2>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              Stages like Qualified, Proposal and Negotiation show where each deal stands.
            </p>
            <button
              onClick={openStageModal}
              className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              <Plus size={16} />
              Add stage
            </button>
          </div>
        ) : (
          <div className="flex flex-1 items-stretch gap-3 overflow-x-auto pb-4">
            {stages.map((stage) => {
              const stageDeals = stage.deals.filter(matchesSearch);
              const stageTotal = sumValues(stageDeals);
              const isDropTarget = dropStageId === stage.stageId;

              return (
                <section
                  key={stage.stageId}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dropStageId !== stage.stageId) setDropStageId(stage.stageId);
                  }}
                  onDragLeave={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget)) setDropStageId(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    moveDeal(e.dataTransfer.getData("text/plain"), stage.stageId);
                    setDraggingId(null);
                    setDropStageId(null);
                  }}
                  className={`flex w-[300px] min-w-[300px] flex-col self-stretch rounded-xl border p-2 transition-colors ${
                    isDropTarget
                      ? "border-emerald-500 bg-emerald-50"
                      : "border-slate-200 bg-[#E7EFE8]"
                  }`}
                >
                  {/* Stage header */}
                  <div className="px-2 pb-2 pt-1">
                    <div className="flex items-center justify-between">
                      <h3 className="truncate text-sm font-semibold">{stage.stageName}</h3>
                      <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-600">
                        {stageDeals.length}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{formatMoney(stageTotal)}</p>
                  </div>

                  {/* Deal cards */}
                  <div className="flex min-h-[80px] flex-1 flex-col gap-2 overflow-y-auto">
                    {stageDeals.map((deal) => {
                      const overdue = isOverdue(deal.expectingClosingDate);
                      const heat = getHeat(deal.rating);
                      const activities = sortActivities(deal.activities);
                      const openId =
                        openActivity?.dealId === deal.id ? openActivity.activityId : null;
                      const openItem = activities.find((a) => a.id === openId);
                      const expanded = !!expandedDeals[deal.id];

                      return (
                        // The heat wave sits behind the white card, which is layered on top.
                        <article
                          key={deal.id}
                          draggable
                          role="link"
                          tabIndex={0}
                          aria-label={`View details for ${deal.name}`}
                          title={heat.label ? `${heat.label} lead · Click to view deal details` : "Click to view deal details"}
                          onClick={() => navigate(`/deals/${deal.id}`)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              navigate(`/deals/${deal.id}`);
                            }
                          }}
                          onDragStart={(e) => {
                            e.dataTransfer.setData("text/plain", String(deal.id));
                            e.dataTransfer.effectAllowed = "move";
                            setDraggingId(deal.id);
                          }}
                          onDragEnd={() => {
                            setDraggingId(null);
                            setDropStageId(null);
                          }}
                          className={`relative cursor-pointer pl-3 outline-none transition-all hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 active:cursor-grabbing ${
                            draggingId === deal.id ? "opacity-40" : ""
                          }`}
                        >
                          <HeatWave heat={heat} />

                          <div className="relative rounded-lg border border-slate-200 bg-white p-3 shadow-[-2px_1px_5px_rgba(15,23,42,0.15)]">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-medium leading-snug">{deal.name}</p>
                            </div>

                            {deal.leadName && (
                              <p className="mt-1 truncate text-xs text-slate-500">{deal.leadName}</p>
                            )}
                            {deal.phoneNumber && (
                              <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                                <Phone size={11} />
                                {deal.phoneNumber}
                              </p>
                            )}

                            {/* Up to 5 activity squares (grey upcoming, green today, red delayed) + an arrow that opens the full list */}
                            {activities.length === 0 ? (
                              <p className="mt-2.5 text-[11px] text-slate-400">No activities assigned</p>
                            ) : (
                              <>
                                <div className="mt-2.5 flex items-center gap-1.5">
                                  {activities.slice(0, 5).map((a) => {
                                    const meta = activityMeta(a);
                                    const active = openId === a.id;
                                    return (
                                      <button
                                        key={a.id}
                                        type="button"
                                        aria-expanded={active}
                                        title={`${humanize(a.activityTypeName)} - ${formatDateTime(a.assignAt)}`}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setOpenActivity(
                                            active ? null : { dealId: deal.id, activityId: a.id }
                                          );
                                        }}
                                        className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${meta.square} ${
                                          active ? `ring-2 ring-offset-1 ${meta.ring}` : ""
                                        }`}
                                      >
                                        <ActivityIcon type={a.activityTypeName} done={!isPending(a)} />
                                      </button>
                                    );
                                  })}

                                  <button
                                    type="button"
                                    aria-expanded={expanded}
                                    aria-label={expanded ? "Hide all activities" : "Show all activities"}
                                    title={expanded ? "Hide all activities" : "Show all activities"}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setExpandedDeals((m) => ({ ...m, [deal.id]: !m[deal.id] }));
                                    }}
                                    className="ml-auto flex h-7 items-center gap-0.5 rounded-md px-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                                  >
                                    <span className="text-[11px] font-medium">{activities.length}</span>
                                    <ChevronDown
                                      size={16}
                                      className={`transition-transform ${expanded ? "rotate-180" : ""}`}
                                    />
                                  </button>
                                </div>

                                {openItem && (
                                  <ActivityPanel
                                    activity={openItem}
                                    deal={deal}
                                    busy={completingId === openItem.id}
                                    onDone={() => markActivityDone(openItem.id)}
                                  />
                                )}

                                {expanded && (
                                  <ul className="mt-2 space-y-1" onClick={(e) => e.stopPropagation()}>
                                    {activities.map((a) => {
                                      const meta = activityMeta(a);
                                      const pending = isPending(a);
                                      return (
                                        <li
                                          key={a.id}
                                          className="flex items-center gap-2 rounded-lg bg-slate-50 px-2 py-1.5 text-xs"
                                        >
                                          <span
                                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${meta.square}`}
                                          >
                                            <ActivityIcon
                                              type={a.activityTypeName}
                                              done={!pending}
                                              size={13}
                                            />
                                          </span>

                                          <div className="min-w-0 flex-1">
                                            <p className="truncate font-medium text-slate-800">
                                              {humanize(a.activityTypeName)}
                                            </p>
                                            <p className="truncate text-slate-500">
                                              {formatDateTime(a.assignAt)} - {meta.label}
                                            </p>
                                          </div>

                                          {pending ? (
                                            <button
                                              type="button"
                                              onClick={() => markActivityDone(a.id)}
                                              disabled={completingId === a.id}
                                              className="flex shrink-0 items-center gap-1 rounded-md bg-emerald-700 px-2 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                                            >
                                              {completingId === a.id ? (
                                                <Loader2 size={12} className="animate-spin" />
                                              ) : (
                                                <Check size={12} />
                                              )}
                                              Mark done
                                            </button>
                                          ) : (
                                            <Check size={14} className="shrink-0 text-slate-300" />
                                          )}
                                        </li>
                                      );
                                    })}
                                  </ul>
                                )}
                              </>
                            )}

                            <div className="mt-3 flex items-center justify-between">
                              <span className="text-sm font-semibold text-slate-900">
                                {formatMoney(deal.dealValue)}
                              </span>

                              <div className="flex items-center gap-2">
                                {deal.expectingClosingDate && (
                                  <span
                                    className={`flex items-center gap-1 text-xs ${
                                      overdue ? "font-medium text-red-600" : "text-slate-500"
                                    }`}
                                  >
                                    <CalendarDays size={12} />
                                    {formatDate(deal.expectingClosingDate)}
                                  </span>
                                )}
                                {deal.leadName && (
                                  <span
                                    title={deal.leadName}
                                    className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-semibold text-emerald-800"
                                  >
                                    {initials(deal.leadName)}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}

                    
{stageDeals.length === 0 && (
                      <p className="rounded-lg border border-dashed border-slate-300 px-3 py-6 text-center text-xs text-slate-500">
                        {query ? "No matching deals" : "Drop a deal here"}
                      </p>
                    )}
                  </div>

                  <button
                    onClick={() => openDealModal(stage.stageId)}
                    className="mt-2 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium text-slate-600 hover:bg-white hover:text-emerald-800"
                  >
                    <Plus size={14} />
                    Add deal
                  </button>
                </section>
              );
            })}

            <button
              onClick={openStageModal}
              className="flex h-12 w-[200px] min-w-[200px] items-center justify-center self-start gap-2 rounded-xl border border-dashed border-slate-400 text-sm font-medium text-slate-600 hover:border-emerald-600 hover:text-emerald-800"
            >
              <Plus size={16} />
              Add stage
            </button>
          </div>
        )}
      </div>

      {/* CREATE PIPELINE */}
      {modal === "pipeline" && (
        <Modal
          title="Create pipeline"
          subtitle="A pipeline is the set of stages your deals move through."
          onClose={closeModal}
          onSubmit={handleCreatePipeline}
          submitLabel={saving ? "Creating..." : "Create pipeline"}
          busy={saving}
          disabled={organizations.length === 0}
        >
          {error && <p className="text-sm text-red-600">{error}</p>}

          <Field label="Pipeline name">
            <input
              autoFocus
              value={pipelineForm.name}
              onChange={(e) => setPipelineForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Enterprise sales"
              className={inputClass}
            />
          </Field>

          <Field label="Organization">
            <select
              value={pipelineForm.organizationId}
              onChange={(e) =>
                setPipelineForm((p) => ({ ...p, organizationId: e.target.value }))
              }
              className={inputClass}
            >
              <option value="">Select organization</option>
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name}
                </option>
              ))}
            </select>
            {organizations.length === 0 && (
              <span className="block text-xs text-amber-600">
                No organizations found. Create one first.
              </span>
            )}
          </Field>
        </Modal>
      )}

      {/* CREATE STAGE */}
      {modal === "stage" && (
        <Modal
          title="Add stage"
          subtitle={currentPipeline ? `Pipeline: ${currentPipeline.name}` : ""}
          onClose={closeModal}
          onSubmit={handleCreateStage}
          submitLabel={saving ? "Adding..." : "Add stage"}
          busy={saving}
        >
          {error && <p className="text-sm text-red-600">{error}</p>}

          <Field label="Stage name">
            <input
              autoFocus
              value={stageForm.name}
              onChange={(e) => setStageForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Qualified"
              className={inputClass}
            />
          </Field>

          <Field label="Position" hint="Stages are shown left to right in this order.">
            <input
              type="number"
              min="0"
              value={stageForm.position}
              onChange={(e) => setStageForm((p) => ({ ...p, position: e.target.value }))}
              className={inputClass}
            />
          </Field>
        </Modal>
      )}

      {/* CREATE DEAL */}
      {modal === "deal" && (
        <Modal
          title="Add deal"
          subtitle={currentPipeline ? `Pipeline: ${currentPipeline.name}` : ""}
          size="lg"
          onClose={closeModal}
          onSubmit={handleCreateDeal}
          submitLabel={saving ? "Adding..." : "Add deal"}
          busy={saving}
        >
          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="space-y-1.5">
            <span className="text-sm font-medium text-slate-700">Lead</span>
            <LeadPicker
              leads={leads}
              loading={leadsLoading}
              selected={selectedLead}
              onSelect={selectLead}
              onClear={() => setDealForm((f) => ({ ...f, leadId: "" }))}
              onCreate={() => setLeadModal(true)}
            />
            <span className="block text-xs text-slate-500">
              Picking a lead fills in the contact details below. Can't find them? Create a new lead.
            </span>
          </div>

          <Field label="Deal name">
            <input
              autoFocus
              value={dealForm.name}
              onChange={(e) => setDealForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Annual licence renewal"
              className={inputClass}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Deal value">
              <input
                type="number"
                min="0"
                value={dealForm.dealValue}
                onChange={(e) => setDealForm((p) => ({ ...p, dealValue: e.target.value }))}
                placeholder="0"
                className={inputClass}
              />
            </Field>
            <Field label="Budget">
              <input
                type="number"
                min="0"
                value={dealForm.budget}
                onChange={(e) => setDealForm((p) => ({ ...p, budget: e.target.value }))}
                placeholder="0"
                className={inputClass}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Expected close">
              <input
                type="date"
                value={dealForm.expectedClosingDate}
                onChange={(e) =>
                  setDealForm((p) => ({ ...p, expectedClosingDate: e.target.value }))
                }
                className={inputClass}
              />
            </Field>
            <Field label="Stage">
              <select
                value={dealForm.stageId}
                onChange={(e) => setDealForm((p) => ({ ...p, stageId: e.target.value }))}
                className={inputClass}
              >
                {stages.map((stage) => (
                  <option key={stage.stageId} value={stage.stageId}>
                    {stage.stageName}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="space-y-1.5">
            <span className="text-sm font-medium text-slate-700">Rating</span>
            <RatingPicker
              value={dealForm.rating}
              onChange={(rating) => setDealForm((p) => ({ ...p, rating }))}
            />
            <span className="block text-xs text-slate-500">
              4-5 shows as hot, 3 as warm and 1-2 as cold on the board.
            </span>
          </div>

          <p className="border-t border-slate-200 pt-4 text-sm font-semibold text-slate-900">
            Contact details
          </p>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Phone">
              <input
                value={dealForm.phoneNumber}
                onChange={(e) => setDealForm((p) => ({ ...p, phoneNumber: e.target.value }))}
                className={inputClass}
              />
            </Field>
            <Field label="Email">
              <input
                type="email"
                value={dealForm.emailId}
                onChange={(e) => setDealForm((p) => ({ ...p, emailId: e.target.value }))}
                className={inputClass}
              />
            </Field>
            <Field label="Instagram">
              <input
                value={dealForm.instagramId}
                onChange={(e) => setDealForm((p) => ({ ...p, instagramId: e.target.value }))}
                className={inputClass}
              />
            </Field>
            <Field label="LinkedIn">
              <input
                value={dealForm.linkedinId}
                onChange={(e) => setDealForm((p) => ({ ...p, linkedinId: e.target.value }))}
                className={inputClass}
              />
            </Field>
            <Field label="Twitter">
              <input
                value={dealForm.twitterId}
                onChange={(e) => setDealForm((p) => ({ ...p, twitterId: e.target.value }))}
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="Address">
            <input
              value={dealForm.address}
              onChange={(e) => setDealForm((p) => ({ ...p, address: e.target.value }))}
              className={inputClass}
            />
          </Field>

          <Field label="Notes">
            <textarea
              rows={3}
              value={dealForm.notes}
              onChange={(e) => setDealForm((p) => ({ ...p, notes: e.target.value }))}
              className={inputClass}
            />
          </Field>

          <div className="space-y-5 border-t border-slate-200 pt-4">
            <PairRows
              label="Custom fields"
              hint="Extra details you want to keep on this deal."
              rows={dealForm.customFields}
              onChange={(customFields) => setDealForm((p) => ({ ...p, customFields }))}
              keyPlaceholder="Field name, e.g. Industry"
              valuePlaceholder="Value"
              addLabel="Add field"
            />

            <PairRows
              label="Deliverables"
              hint="Things you owe the client, with a due date and time."
              rows={dealForm.deliverables}
              onChange={(deliverables) => setDealForm((p) => ({ ...p, deliverables }))}
              valueType="datetime-local"
              keyPlaceholder="Deliverable, e.g. Proposal"
              addLabel="Add deliverable"
            />
          </div>
        </Modal>
      )}

      {/* CREATE LEAD (from inside the deal form) */}
      {leadModal && (
        <CreateLeadModal
          onClose={() => setLeadModal(false)}
          onCreated={handleLeadCreated}
        />
      )}

    </div>
  );
}
