import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";

import {
  ArrowLeft, Check, X, Phone, Mail, MapPin, Star, Globe,
  LoaderCircle, RefreshCw, CalendarDays, CalendarClock, Pencil, Plus,
  Link2, ClipboardList, Clock3, CircleCheck, Filter,
} from "lucide-react";

import InstagramIcon from "@mui/icons-material/Instagram";
import LinkedInIcon from "@mui/icons-material/LinkedIn";
import XIcon from "@mui/icons-material/X";

import axiosInstance from "../api/axiosInstance";

const API = {
  deal: (dealId) => `/deals/${dealId}`,
  activities: "/activity",
};

const CURRENCY = "INR";
const LOCALE = "en-IN";

/* ------------------------------------------------------------------
   HELPERS
------------------------------------------------------------------- */

const formatMoney = (amount) => {
  if (amount === null || amount === undefined || amount === "") return "—";

  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: CURRENCY,
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(LOCALE, { day: "numeric", month: "long", year: "numeric" });
};

const formatDateTime = (value) => {
  if (!value) return "Not scheduled";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not scheduled";
  return date.toLocaleString(LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const humanize = (value = "") =>
  String(value)
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());

const getErrorMessage = (err) => {
  const data = err.response?.data;
  if (typeof data === "string" && data.trim()) return data;
  if (data?.message) return data.message;
  if (data?.error) return data.error;
  return err.message || "Something went wrong.";
};

const isOverdue = (value) => {
  if (!value) return false;
  const due = new Date(value);
  if (Number.isNaN(due.getTime())) return false;
  due.setHours(23, 59, 59, 999);
  return due < new Date();
};

const getRatingLabel = (rating) => {
  if (rating === null || rating === undefined || rating === "") return "Not rated";

  const value = Number(rating);

  if (!Number.isNaN(value)) {
    if (value >= 4) return "Hot";
    if (value === 3) return "Warm";
    if (value >= 1) return "Cold";
    return "Not rated";
  }

  return humanize(rating);
};

const getRatingStyle = (rating) => {
  const label = getRatingLabel(rating);
  if (label === "Hot") return "bg-red-50 text-red-700 border-red-200";
  if (label === "Warm") return "bg-amber-50 text-amber-700 border-amber-200";
  if (label === "Cold") return "bg-sky-50 text-sky-700 border-sky-200";
  return "bg-slate-100 text-slate-600 border-slate-200";
};

const getExternalUrl = (value, type) => {
  if (!value) return undefined;
  const input = String(value).trim();
  if (!input) return undefined;
  if (/^https?:\/\//i.test(input)) return input;

  const handle = input.replace(/^@/, "");
  if (type === "linkedin") return `https://www.linkedin.com/in/${handle}`;
  if (type === "instagram") return `https://www.instagram.com/${handle}`;
  if (type === "twitter") return `https://x.com/${handle}`;
  return undefined;
};

/* ------------------------------------------------------------------
   UI COMPONENTS
------------------------------------------------------------------- */

const CARD = "rounded-2xl bg-white p-5 ring-1 ring-slate-900/5 sm:p-6";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500";

function Card({ title, children, className = "" }) {
  return (
    <section className={`${CARD} flex min-h-0 flex-col ${className}`}>
      <h2 className="mb-3 shrink-0 text-base font-semibold text-slate-900">{title}</h2>
      <div className="min-h-0 flex-1 lg:overflow-y-auto">{children}</div>
    </section>
  );
}

const EDIT_FIELDS = [
  ["name", "Deal name"],
  ["dealValue", "Deal value", "number"],
  ["budget", "Client budget", "number"],
  ["expectedClosingDate", "Expected closing", "date"],
  ["rating", "Rating (1 to 5)", "number"],
  ["phoneNumber", "Phone", "tel"],
  ["emailId", "Email", "email"],
  ["address", "Address"],
  ["linkedinId", "LinkedIn"],
  ["instagramId", "Instagram"],
  ["twitterId", "X (Twitter)"],
];

const INPUT = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none";

const Empty = ({ children }) => <p className="text-sm text-slate-500">{children}</p>;

function Fields({ items }) {
  return (
    <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-sm text-slate-500">{label}</dt>
          <dd className="mt-1 break-words text-sm font-medium text-slate-900">{value || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

function ActivityItem({ activity, isLast, onMarkDone, onSaveNotes, updating, notesUpdating }) {
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesDraft, setNotesDraft] = useState(activity.notes || "");
  const status = activity.activityStatus || "PENDING";
  const done = status === "COMPLETED";
  const cancelled = status === "CANCELLED";
  const late =
    status === "PENDING" &&
    !!activity.assignedAt &&
    new Date(activity.assignedAt) < new Date();

  const statusLabel = late ? "Overdue" : humanize(status);
  const statusStyle = late
    ? "border-red-200 bg-red-50 text-red-700"
    : done
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : cancelled
        ? "border-slate-200 bg-slate-100 text-slate-600"
        : "border-amber-200 bg-amber-50 text-amber-700";

  const TypeIcon = done ? CircleCheck : cancelled ? X : CalendarClock;

  return (
    <li className="relative flex gap-3 pb-4 last:pb-0">
      {!isLast && (
        <span className="absolute bottom-0 left-[15px] top-8 w-px bg-slate-200" />
      )}
      <span
        className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
          done
            ? "bg-emerald-100 text-emerald-700"
            : cancelled
              ? "bg-slate-100 text-slate-500"
              : late
                ? "bg-red-100 text-red-700"
                : "bg-amber-100 text-amber-700"
        }`}
      >
        <TypeIcon size={15} />
      </span>

      <div className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="break-words text-sm font-semibold text-slate-900">
              {activity.name || humanize(activity.activityTypeName || "Activity")}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              {humanize(activity.activityTypeName || "Activity")}
            </p>
          </div>
          <span className={`shrink-0 rounded-full border px-2 py-1 text-[11px] font-semibold ${statusStyle}`}>
            {statusLabel}
          </span>
        </div>

        <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
          <Clock3 size={13} />
          {formatDateTime(activity.assignedAt)}
        </p>

        {activity.completedAt && (
          <p className="mt-1 text-xs text-emerald-700">
            Completed {formatDateTime(activity.completedAt)}
          </p>
        )}

        <div className="mt-3">
          {editingNotes ? (
            <div className="space-y-2">
              <textarea
                autoFocus
                rows={3}
                maxLength={2000}
                value={notesDraft}
                onChange={(event) => setNotesDraft(event.target.value)}
                placeholder="Add notes about this activity..."
                className={INPUT}
                aria-label="Activity notes"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setNotesDraft(activity.notes || "");
                    setEditingNotes(false);
                  }}
                  disabled={notesUpdating}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await onSaveNotes(activity.id, notesDraft);
                      setEditingNotes(false);
                    } catch {
                      // Keep the editor open so the user can retry.
                    }
                  }}
                  disabled={notesUpdating}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  {notesUpdating && <LoaderCircle size={13} className="animate-spin" />}
                  {notesUpdating ? "Saving..." : "Save notes"}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setEditingNotes(true)}
              className={`block w-full rounded-lg bg-slate-50 p-3 text-left text-sm leading-6 hover:bg-slate-100 ${FOCUS}`}
              title="Click to edit activity notes"
            >
              {activity.notes ? (
                <span className="whitespace-pre-wrap break-words text-slate-600">{activity.notes}</span>
              ) : (
                <span className="text-slate-400">+ Add notes</span>
              )}
              <span className="ml-2 text-xs font-medium text-emerald-700">Edit</span>
            </button>
          )}
        </div>

        {activity.link && (
          <a
            href={activity.link}
            target="_blank"
            rel="noreferrer"
            className={`mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline ${FOCUS}`}
          >
            <Link2 size={13} />
            Open activity link
          </a>
        )}

        {status === "PENDING" && (
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={() => onMarkDone(activity.id)}
              disabled={updating}
              className={`inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 ${FOCUS}`}
            >
              {updating ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <Check size={14} />
              )}
              {updating ? "Updating..." : "Mark as done"}
            </button>
          </div>
        )}
      </div>
    </li>
  );
}

/* ------------------------------------------------------------------
   MAIN PAGE
------------------------------------------------------------------- */

export default function DealDetailPage() {
  const { dealId } = useParams();
  const navigate = useNavigate();

  const [dealData, setDealData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState(null); // null = not editing
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const [activityFormOpen, setActivityFormOpen] = useState(false);
  const [activitySaving, setActivitySaving] = useState(false);
  const [activityError, setActivityError] = useState("");
  const [activitySuccess, setActivitySuccess] = useState("");
  const [activityActionError, setActivityActionError] = useState("");
  const [activityUpdatingId, setActivityUpdatingId] = useState(null);
  const [activityFilter, setActivityFilter] = useState("ALL");
  const [activityDraft, setActivityDraft] = useState({
    title: "",
    activityTypeName: "TASK",
    assignedAt: "",
    link: "",
    notes: "",
  });

  const fetchDeal = useCallback(async () => {
    if (!dealId) {
      setError("Deal ID is missing.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");
      const { data } = await axiosInstance.get(API.deal(dealId));
      setDealData(data);
    } catch (err) {
      console.error("Deal detail fetch error:", err);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [dealId]);

  useEffect(() => {
    fetchDeal();
  }, [fetchDeal]);

  // Full-page loader only on first load, so Refresh keeps the page in place
  if (loading && !dealData) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center gap-3 bg-slate-50 text-sm text-slate-500">
        <LoaderCircle size={22} className="animate-spin text-emerald-700" />
        Loading deal details...
      </div>
    );
  }

  if (error || !dealData?.deal) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-7 text-center ring-1 ring-slate-900/5">
          <h2 className="text-base font-semibold text-slate-900">Unable to load deal</h2>
          <p className="mt-2 text-sm text-slate-500">
            {error || "The requested deal could not be found."}
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <button
              onClick={() => navigate(-1)}
              className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Go back
            </button>
            <button
              onClick={fetchDeal}
              className="flex items-center gap-2 rounded-full bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              <RefreshCw size={14} />
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ----------------------------- DATA ----------------------------- */

  const { deal, activities = [], organizationName, pipelineName, stageName } = dealData;

  const toEntries = (obj) => (obj && typeof obj === "object" ? Object.entries(obj) : []);
  const customFields = toEntries(deal.customFields);
  const deliverables = toEntries(deal.deliverableFields);
  const time = (a) => (a.assignedAt ? new Date(a.assignedAt).getTime() : 0);
  const sortedActivities = [...activities].sort((a, b) => time(b) - time(a));
  const completedCount = activities.filter((a) => a.activityStatus === "COMPLETED").length;
  const pendingCount = activities.filter((a) => a.activityStatus === "PENDING").length;
  const overdueCount = activities.filter(
    (a) => a.activityStatus === "PENDING" && a.assignedAt && new Date(a.assignedAt) < new Date()
  ).length;

  const filteredActivities = sortedActivities.filter((activity) => {
    if (activityFilter === "COMPLETED") return activity.activityStatus === "COMPLETED";
    if (activityFilter === "OVERDUE") {
      return activity.activityStatus === "PENDING" &&
        activity.assignedAt &&
        new Date(activity.assignedAt) < new Date();
    }
    if (activityFilter === "UPCOMING") {
      return activity.activityStatus === "PENDING" &&
        (!activity.assignedAt || new Date(activity.assignedAt) >= new Date());
    }
    return true;
  });
  const ratingLabel = getRatingLabel(deal.rating);
  const overdue = isOverdue(deal.expectedClosingDate);

  const contacts = [
    ["Phone", deal.phoneNumber, Phone, deal.phoneNumber && `tel:${deal.phoneNumber}`],
    ["Email", deal.emailId, Mail, deal.emailId && `mailto:${deal.emailId}`],
    ["Address", deal.address, MapPin],
    ["LinkedIn", deal.linkedinId, LinkedInIcon, getExternalUrl(deal.linkedinId, "linkedin")],
    ["Instagram", deal.instagramId, InstagramIcon, getExternalUrl(deal.instagramId, "instagram")],
    ["X (Twitter)", deal.twitterId, XIcon, getExternalUrl(deal.twitterId, "twitter")],
  ];

  const metrics = [
    ["Deal value", formatMoney(deal.dealValue)],
    ["Client budget", formatMoney(deal.budget)],
    [overdue ? "Closing date passed" : "Expected closing", formatDate(deal.expectedClosingDate), overdue],
    ["Activities completed", `${completedCount} of ${activities.length}`],
  ];

  /* ----------------------------- EDIT ----------------------------- */

  const startEdit = () => {
    setSaveError("");
    setDraft(
      Object.fromEntries(
        [...EDIT_FIELDS.map(([key]) => key), "notes"].map((key) => [key, deal[key] ?? ""])
      )
    );
  };

  const saveDeal = async (event) => {
    event.preventDefault();
    // PATCH: send only the fields that differ from the saved deal
    const changes = Object.fromEntries(
      Object.entries(draft)
        .filter(([key, value]) => String(value) !== String(deal[key] ?? ""))
        .map(([key, value]) => {
          if (value === "") return [key, null]; // cleared field
          const numeric = ["dealValue", "budget", "rating"].includes(key);
          return [key, numeric ? Number(value) : value];
        })
    );

    if (Object.keys(changes).length === 0) {
      setDraft(null);
      return;
    }

    try {
      setSaving(true);
      setSaveError("");
      await axiosInstance.patch(API.deal(dealId), changes);
      setDraft(null);
      await fetchDeal();
    } catch (err) {
      setSaveError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const change = (key) => (event) => setDraft({ ...draft, [key]: event.target.value });

  const changeActivity = (key) => (event) => {
    setActivityDraft((current) => ({ ...current, [key]: event.target.value }));
  };

  const createActivity = async (event) => {
    event.preventDefault();

    const title = activityDraft.title.trim();
    const activityTypeName = activityDraft.activityTypeName.trim();

    if (!title || !activityTypeName) {
      setActivityError("Activity title and type are required.");
      return;
    }

    const payload = {
      title,
      activityTypeName,
      dealId: deal.id || dealId,
      pipelineId: deal.pipelineId || deal.pipeline?.id || null,
      assignedAt: activityDraft.assignedAt || null,
      link: activityDraft.link.trim() || null,
      notes: activityDraft.notes.trim() || null,
      icon: "calendar",
      color: "emerald",
    };

    try {
      setActivitySaving(true);
      setActivityError("");
      setActivitySuccess("");

      await axiosInstance.post(API.activities, payload);

      setActivityDraft({
        title: "",
        activityTypeName: "TASK",
        assignedAt: "",
        link: "",
        notes: "",
      });
      setActivityFormOpen(false);
      setActivitySuccess("Activity created successfully.");
      await fetchDeal();
    } catch (err) {
      setActivityError(getErrorMessage(err));
    } finally {
      setActivitySaving(false);
    }
  };

  const saveActivityNotes = async (activityId, notes) => {
    try {
      setActivityUpdatingId(`notes-${activityId}`);
      setActivityActionError("");

      await axiosInstance.patch(`${API.activities}/${activityId}`, {
        notes: notes.trim() || null,
      });

      await fetchDeal();
    } catch (err) {
      setActivityActionError(getErrorMessage(err));
      throw err;
    } finally {
      setActivityUpdatingId(null);
    }
  };

  const markActivityDone = async (activityId) => {
    try {
      setActivityUpdatingId(activityId);
      setActivityActionError("");

      await axiosInstance.patch(`${API.activities}/${activityId}`, {
        activityStatus: "COMPLETED",
      });

      await fetchDeal();
    } catch (err) {
      setActivityActionError(getErrorMessage(err));
    } finally {
      setActivityUpdatingId(null);
    }
  };

  /* ----------------------------- UI ----------------------------- */

  const button = `inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 ${FOCUS}`;
  const primary = `inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 ${FOCUS}`;

  return (
    <div className="flex min-h-dvh flex-col gap-4 bg-slate-50 p-4 text-slate-900 lg:h-dvh lg:min-h-0 lg:overflow-hidden lg:px-6">
      <header className="flex shrink-0 flex-wrap items-center gap-3">
        <button onClick={() => navigate(-1)} className={button} aria-label="Back">
          <ArrowLeft size={16} />
        </button>
        <div className="mr-auto min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="break-words text-xl font-semibold">{deal.name || "Untitled deal"}</h1>
            <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${getRatingStyle(deal.rating)}`}>
              <Star size={12} fill="currentColor" /> {ratingLabel}
            </span>
            {stageName && <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">{stageName}</span>}
          </div>
          <p className="text-sm text-slate-500">
            {[organizationName, pipelineName].filter(Boolean).join(", ")}
          </p>
        </div>

        {draft ? (
          <>
            <button key="cancel" type="button" onClick={() => setDraft(null)} disabled={saving} className={button}>
              <X size={16} /> Cancel
            </button>
            <button key="save" type="submit" form="deal-form" disabled={saving} className={primary}>
              <Check size={16} /> {saving ? "Saving..." : "Save changes"}
            </button>
          </>
        ) : (
          <>
            <button key="refresh" type="button" onClick={fetchDeal} className={button}>
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
            </button>
            <button key="edit" type="button" onClick={startEdit} className={primary}>
              <Pencil size={16} /> Edit deal
            </button>
          </>
        )}
      </header>

      <dl className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map(([label, value, alert]) => (
          <div key={label} className="rounded-xl bg-white px-4 py-3 ring-1 ring-slate-900/5">
            <dt className={`text-xs ${alert ? "text-red-600" : "text-slate-500"}`}>{label}</dt>
            <dd className={`mt-1 break-words text-lg font-semibold tabular-nums ${alert ? "text-red-700" : ""}`}>{value}</dd>
          </div>
        ))}
      </dl>

      <main className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-3 lg:grid-rows-[minmax(0,1fr)]">
        {draft ? (
          <Card title="Edit deal" className="lg:col-span-2">
            <form id="deal-form" onSubmit={saveDeal} className="grid gap-4 px-1 sm:grid-cols-2">
              {saveError && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{saveError}</p>}
              {EDIT_FIELDS.map(([key, label, type = "text"]) => (
                <label key={key} className="text-sm text-slate-600">
                  {label}
                  <input
                    type={type}
                    min={key === "rating" ? 1 : type === "number" ? 0 : undefined}
                    max={key === "rating" ? 5 : undefined}
                    required={key === "name"}
                    value={draft[key]}
                    onChange={change(key)}
                    className={INPUT}
                  />
                </label>
              ))}
              <label className="text-sm text-slate-600 sm:col-span-2">
                Notes
                <textarea rows={4} value={draft.notes} onChange={change("notes")} className={INPUT} />
              </label>
            </form>
          </Card>
        ) : (
          <>
            <Card title="Contact and social">
              <div className="space-y-1">
                {contacts.map(([label, value, Icon, href]) => {
                  const Tag = href ? "a" : "div";
                  return (
                    <Tag
                      key={label}
                      href={href || undefined}
                      target={href?.startsWith("http") ? "_blank" : undefined}
                      rel={href?.startsWith("http") ? "noreferrer" : undefined}
                      className={`flex items-center gap-3 rounded-lg p-1.5 ${href ? `hover:bg-emerald-50 ${FOCUS}` : ""}`}
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                        {[Phone, Mail, MapPin].includes(Icon) ? <Icon size={17} /> : <Icon sx={{ fontSize: 17 }} />}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs text-slate-500">{label}</span>
                        <span className={`block break-words text-sm ${value ? "font-medium" : "text-slate-400"}`}>{value || "Not added"}</span>
                      </span>
                    </Tag>
                  );
                })}
              </div>
            </Card>

            <div className="flex min-h-0 flex-col gap-4">
              <Card title="Notes" className="lg:flex-1">
                {deal.notes ? (
                  <p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">{deal.notes}</p>
                ) : (
                  <Empty>No notes added.</Empty>
                )}
              </Card>

              <Card title="Deliverables" className="lg:flex-1">
                {deliverables.length ? (
                  <ul className="divide-y divide-slate-100">
                    {deliverables.map(([name, date]) => (
                      <li key={name} className="py-2">
                        <p className="text-sm font-medium">{humanize(name)}</p>
                        <p className="flex items-center gap-2 text-xs text-slate-500">
                          <CalendarDays size={13} /> {formatDateTime(date)}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Empty>No deliverables added.</Empty>
                )}
              </Card>

              {customFields.length > 0 && (
                <Card title="Custom fields" className="lg:flex-1">
                  <Fields
                    items={customFields.map(([key, value]) => [
                      humanize(key),
                      value && typeof value === "object" ? JSON.stringify(value) : String(value ?? "—"),
                    ])}
                  />
                </Card>
              )}
            </div>
          </>
        )}

        <Card title="Activity timeline">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm text-slate-500">
                {activities.length} total {activities.length === 1 ? "activity" : "activities"}
              </p>
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-amber-50 px-2.5 py-1 font-medium text-amber-700">
                  {pendingCount} pending
                </span>
                <span className="rounded-full bg-red-50 px-2.5 py-1 font-medium text-red-700">
                  {overdueCount} overdue
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700">
                  {completedCount} completed
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setActivityFormOpen((open) => !open);
                setActivityError("");
                setActivitySuccess("");
              }}
              className={primary}
            >
              {activityFormOpen ? <X size={15} /> : <Plus size={15} />}
              {activityFormOpen ? "Close" : "Create activity"}
            </button>
          </div>

          {activitySuccess && (
            <p role="status" className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              {activitySuccess}
            </p>
          )}

          {activityActionError && (
            <p role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {activityActionError}
            </p>
          )}

          {activityFormOpen && (
            <form
              onSubmit={createActivity}
              className="mb-5 space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <ClipboardList size={16} className="text-emerald-700" />
                New activity
              </div>

              {activityError && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {activityError}
                </p>
              )}

              <label className="block text-xs font-medium text-slate-600">
                Activity title *
                <input
                  required
                  maxLength={150}
                  value={activityDraft.title}
                  onChange={changeActivity("title")}
                  placeholder="e.g. Follow up with client"
                  className={INPUT}
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-medium text-slate-600">
                  Activity type *
                  <input
                    required
                    maxLength={60}
                    value={activityDraft.activityTypeName}
                    onChange={changeActivity("activityTypeName")}
                    placeholder="e.g. CALL, MEETING, TASK"
                    className={INPUT}
                  />
                </label>

                <label className="block text-xs font-medium text-slate-600">
                  Due date and time
                  <input
                    type="datetime-local"
                    value={activityDraft.assignedAt}
                    onChange={changeActivity("assignedAt")}
                    className={INPUT}
                  />
                </label>
              </div>

              <label className="block text-xs font-medium text-slate-600">
                Activity link
                <input
                  type="url"
                  value={activityDraft.link}
                  onChange={changeActivity("link")}
                  placeholder="https://..."
                  className={INPUT}
                />
              </label>

              <label className="block text-xs font-medium text-slate-600">
                Notes
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={activityDraft.notes}
                  onChange={changeActivity("notes")}
                  placeholder="Add context or an outcome to remember..."
                  className={INPUT}
                />
              </label>

              <div className="flex flex-wrap justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setActivityFormOpen(false);
                    setActivityError("");
                  }}
                  disabled={activitySaving}
                  className={button}
                >
                  Cancel
                </button>
                <button type="submit" disabled={activitySaving} className={primary}>
                  {activitySaving ? (
                    <LoaderCircle size={15} className="animate-spin" />
                  ) : (
                    <Plus size={15} />
                  )}
                  {activitySaving ? "Creating..." : "Save activity"}
                </button>
              </div>
            </form>
          )}

          <div className="mb-4 flex items-center gap-2">
            <Filter size={14} className="shrink-0 text-slate-400" />
            <div className="flex flex-wrap gap-1.5">
              {[
                ["ALL", "All"],
                ["UPCOMING", "Upcoming"],
                ["OVERDUE", "Overdue"],
                ["COMPLETED", "Completed"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setActivityFilter(value)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    activityFilter === value
                      ? "bg-emerald-700 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {filteredActivities.length ? (
            <ol className="space-y-1">
              {filteredActivities.map((activity, index) => (
                <ActivityItem
                  key={activity.id}
                  activity={activity}
                  isLast={index === filteredActivities.length - 1}
                  onMarkDone={markActivityDone}
                  onSaveNotes={saveActivityNotes}
                  updating={activityUpdatingId === activity.id}
                  notesUpdating={activityUpdatingId === `notes-${activity.id}`}
                />
              ))}
            </ol>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center">
              <CalendarDays size={22} className="mx-auto text-slate-300" />
              <p className="mt-2 text-sm font-medium text-slate-700">
                {activities.length ? "No activities in this filter" : "No activities yet"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {activities.length
                  ? "Choose another filter to see more activities."
                  : "Create an activity to keep track of the next step for this deal."}
              </p>
            </div>
          )}
        </Card>
      </main>
    </div>
  );
}
