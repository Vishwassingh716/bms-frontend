import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";

import {
  ArrowLeft, Check, X, Phone, Mail, MapPin, Star, Globe,
  LoaderCircle, RefreshCw, CalendarDays, Pencil,
} from "lucide-react";

import InstagramIcon from "@mui/icons-material/Instagram";
import LinkedInIcon from "@mui/icons-material/LinkedIn";
import XIcon from "@mui/icons-material/X";

import axiosInstance from "../api/axiosInstance";

const API = {
  deal: (dealId) => `/deals/${dealId}`,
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

function ActivityItem({ activity, isLast }) {
  const done = activity.activityStatus === "COMPLETED";
  const cancelled = activity.activityStatus === "CANCELLED";
  const late = activity.activityStatus === "PENDING" && !!activity.assignedAt && new Date(activity.assignedAt) < new Date();
  const dot = late ? "bg-white ring-2 ring-inset ring-red-500" : done ? "bg-emerald-600 text-white" : cancelled ? "bg-slate-200 text-slate-500" : "bg-white ring-2 ring-inset ring-amber-400";

  return (
    <li className="relative flex gap-4 pb-6 last:pb-0">
      {!isLast && <span className="absolute bottom-0 left-[9px] top-6 w-px bg-slate-200" />}
      <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${dot}`}>
        {done && <Check size={12} />}
        {cancelled && <X size={12} />}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="break-words text-sm font-semibold">
          {activity.name || humanize(activity.activityTypeName || "Activity")}
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          {humanize(activity.activityTypeName || "Activity")}, {humanize(activity.activityStatus || "Unknown").toLowerCase()}
          {late && <span className="ml-2 rounded-full bg-red-50 px-2 py-0.5 font-medium text-red-700">Overdue</span>}
        </p>
        <p className="mt-1 text-xs text-slate-500">{formatDateTime(activity.assignedAt)}</p>
        {activity.completedAt && (
          <p className="mt-1 text-xs text-emerald-700">Completed {formatDateTime(activity.completedAt)}</p>
        )}
        {activity.notes && (
          <p className="mt-2 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm text-slate-600">{activity.notes}</p>
        )}
        {activity.link && (
          <a href={activity.link} target="_blank" rel="noreferrer" className={`mt-2 inline-block text-xs font-medium text-emerald-700 hover:underline ${FOCUS}`}>
            Open activity link
          </a>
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

        <Card title={`Activity (${activities.length})`}>
          {sortedActivities.length ? (
            <ol>
              {sortedActivities.map((activity, index) => (
                <ActivityItem key={activity.id} activity={activity} isLast={index === sortedActivities.length - 1} />
              ))}
            </ol>
          ) : (
            <Empty>Activities for this deal will appear here.</Empty>
          )}
        </Card>
      </main>
    </div>
  );
}
