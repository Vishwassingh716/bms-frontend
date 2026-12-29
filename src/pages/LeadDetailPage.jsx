import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import {
  ArrowLeft, Pencil, Check, X, Phone, Mail, MapPin, Star, Globe, Lock,
  Plus, Trash2, LoaderCircle, RefreshCw, ChevronRight, StickyNote,
  Users, UserPlus, ShieldCheck,
} from "lucide-react";
import InstagramIcon from "@mui/icons-material/Instagram";
import LinkedInIcon from "@mui/icons-material/LinkedIn";
import XIcon from "@mui/icons-material/X";
import axiosInstance from "../api/axiosInstance";

const VISIBILITY_TABS = [
  { value: "PUBLIC", label: "Public", icon: Globe },
  { value: "PRIVATE", label: "Private", icon: Lock },
];

const EDITABLE_TEXT_FIELDS = [
  "name", "phoneNumber", "emailId", "instagramId",
  "linkedinId", "twitterId", "address", "notes",
];

const FILLED_INPUT =
  "w-full rounded-lg border border-transparent bg-[#E8EEE7] px-3 py-2 text-[13px] text-[#26352D] outline-none transition placeholder:text-[#A1ACA1] focus:border-[#00A875] focus:bg-white focus:ring-2 focus:ring-[#00A875]/10 disabled:opacity-60";

const NOTES_INPUT =
  "w-full resize-y rounded-xl border border-[#EBDDA3] bg-[#FFF8DC] px-4 py-3 text-[13px] leading-6 text-[#5C4B14] outline-none transition placeholder:text-[#B5A66B] focus:border-[#D9B93C] focus:ring-2 focus:ring-[#F2D45C]/30 disabled:opacity-60";

const SOCIALS = [
  {
    key: "instagramId",
    type: "instagram",
    label: "Instagram",
    placeholder: "Instagram username",
    Icon: InstagramIcon,
    hover: "hover:text-[#E1306C]",
  },
  {
    key: "linkedinId",
    type: "linkedin",
    label: "LinkedIn",
    placeholder: "LinkedIn profile",
    Icon: LinkedInIcon,
    hover: "hover:text-[#0A66C2]",
  },
  {
    key: "twitterId",
    type: "twitter",
    label: "Twitter / X",
    placeholder: "Username",
    Icon: XIcon,
    hover: "hover:text-[#000000]",
  },
];

const getInitials = (name) => {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "L";
  return (parts[0][0] + (parts[1]?.[0] || "")).toUpperCase();
};

const formatDesignation = (value) =>
  value
    ? String(value)
        .replace(/[_-]+/g, " ")
        .toLowerCase()
        .replace(/\b\w/g, (char) => char.toUpperCase())
    : "";

const humanizeKey = (key) =>
  String(key || "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());

const formatDateTime = (date) => {
  if (!date) return "—";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
};

const formatDateOnly = (date) => {
  if (!date) return "—";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
  });
};

const getVisibilityStyle = (visibility) =>
  String(visibility || "").toUpperCase() === "PRIVATE"
    ? "bg-[#FFF4DB] text-[#A66B12] border-[#F0D69B]"
    : "bg-[#E0F3E7] text-[#27804B] border-[#B8DDC5]";

const formatVisibility = (visibility) => {
  if (!visibility) return "—";
  const value = String(visibility);
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
};

const buildSocialUrl = (type, value) => {
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  const handle = value.replace(/^@/, "");
  switch (type) {
    case "instagram": return `https://instagram.com/${handle}`;
    case "linkedin": return `https://linkedin.com/in/${handle}`;
    case "twitter": return `https://x.com/${handle}`;
    default: return null;
  }
};

const leadToForm = (lead) => ({
  name: lead.name || "",
  phoneNumber: lead.phoneNumber || "",
  emailId: lead.emailId || "",
  instagramId: lead.instagramId || "",
  linkedinId: lead.linkedinId || "",
  twitterId: lead.twitterId || "",
  address: lead.address || "",
  notes: lead.notes || "",
  visibility: String(lead.visibility || "PUBLIC").toUpperCase(),
  rating: Number(lead.rating) || 0,
});

let rowCounter = 0;
const nextRowId = () => `row-${++rowCounter}`;

const customFieldsToRows = (fields) =>
  Object.entries(fields || {}).map(([key, value]) => ({
    id: nextRowId(),
    key,
    value: value == null ? "" : String(value),
  }));

const rowsToCustomFields = (rows) => {
  const result = {};
  rows.forEach(({ key, value }) => {
    const cleanKey = key.trim();
    if (cleanKey) result[cleanKey] = value.trim();
  });
  return result;
};

const customFieldsEqual = (a, b) => {
  const normalize = (obj) =>
    JSON.stringify(
      Object.entries(obj || {})
        .map(([k, v]) => [k, v == null ? "" : String(v)])
        .sort(([x], [y]) => x.localeCompare(y))
    );
  return normalize(a) === normalize(b);
};

const SectionTitle = ({ children, action }) => (
  <div className="mb-4 flex items-center justify-between gap-3">
    <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#89958A]">
      {children}
    </h2>
    {action}
  </div>
);

const Field = ({ label, icon, children }) => (
  <div className="min-w-0">
    <div className="mb-1.5 flex items-center gap-1.5 text-[11px] text-[#89958A]">
      {icon && <span className="flex shrink-0 text-[#A1AEA2]">{icon}</span>}
      <span className="truncate">{label}</span>
    </div>
    <div className="min-w-0 text-[13px] text-[#26352D]">{children}</div>
  </div>
);

const Empty = () => <span className="text-[#A1ACA1]">—</span>;

const StarRating = ({ value = 0, onChange, size = 15 }) => {
  const editable = typeof onChange === "function";
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => {
        const icon = (
          <Star
            size={size}
            className={star <= value
              ? "fill-[#F2B53A] text-[#F2B53A]"
              : "fill-transparent text-[#B9C4BA]"}
          />
        );
        if (!editable) return <span key={star}>{icon}</span>;
        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star === value ? 0 : star)}
            aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
            className="rounded p-0.5 transition hover:scale-110"
          >
            {icon}
          </button>
        );
      })}
    </div>
  );
};

const PersonBlock = ({ label, person }) => {
  if (!person) return null;
  const isActive = String(person.status || "").toUpperCase() === "ACTIVE";
  return (
    <section>
      <SectionTitle>{label}</SectionTitle>
      <div className="flex items-start gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#D3E1D3] bg-[#DCE8DA] text-[11px] font-semibold text-[#397052]">
          {getInitials(person.name)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-[13px] font-semibold leading-5 text-[#26352D]">
              {person.name || "—"}
            </p>
            {person.status && (
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  isActive ? "bg-[#00A875]" : "bg-[#B9C4BA]"
                }`}
                title={formatVisibility(person.status)}
              />
            )}
          </div>
          {person.designation && (
            <p className="text-[11px] leading-4 text-[#89958A]">
              {formatDesignation(person.designation)}
            </p>
          )}
          {person.emailId && (
            <p className="mt-1 truncate text-xs text-[#5D7465]" title={person.emailId}>
              {person.emailId}
            </p>
          )}
          {person.joiningDate && (
            <p className="mt-0.5 text-[11px] text-[#89958A]">
              Joined {formatDateOnly(person.joiningDate)}
            </p>
          )}
        </div>
      </div>
    </section>
  );
};

const LeadDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [lead, setLead] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState(null);
  const [customRows, setCustomRows] = useState([]);
  const successTimer = useRef(null);

  // Lead access sharing
  const [accessModal, setAccessModal] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [leadShares, setLeadShares] = useState([]);
  const [updatingShareId, setUpdatingShareId] = useState(null);
  const [deletingShareId, setDeletingShareId] = useState(null);
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [accessLevel, setAccessLevel] = useState("VIEW");
  const [accessLoading, setAccessLoading] = useState(false);
  const [accessSubmitting, setAccessSubmitting] = useState(false);
  const [accessError, setAccessError] = useState("");
  const [accessSuccess, setAccessSuccess] = useState("");

  const fetchLead = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await axiosInstance.get(`/Leads/${id}`);
      setLead(response.data);
    } catch (err) {
      console.error("Failed to fetch lead:", err);
      setError(err.response?.data?.message || "Unable to load this lead. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchLead();
  }, [fetchLead]);

  useEffect(() => () => clearTimeout(successTimer.current), []);

  const showSuccess = (message) => {
    setSuccess(message);
    clearTimeout(successTimer.current);
    successTimer.current = setTimeout(() => setSuccess(""), 4000);
  };

  const fetchLeadShares = async () => {
    try {
      const response = await axiosInstance.get(`/Leads/share/${lead.id}`);
      const data = response.data;
      setLeadShares(Array.isArray(data) ? data : data?.content || data?.shares || []);
    } catch (err) {
      console.error("Failed to load lead shares:", err);
      setAccessError(err.response?.data?.message || "Unable to load shared access.");
    }
  };

  const openAccessModal = async () => {
    setAccessModal(true);
    setAccessError("");
    setAccessSuccess("");
    setSelectedEmployee("");
    try {
      setAccessLoading(true);
      const [employeeResponse, sharesResponse] = await Promise.all([
        axiosInstance.get("/users/employee"),
        axiosInstance.get(`/Leads/share/${lead.id}`),
      ]);
      const employeeData = employeeResponse.data;
      const employeeList = Array.isArray(employeeData)
        ? employeeData
        : employeeData?.content || employeeData?.employees || employeeData?.data || [];
      setEmployees(Array.isArray(employeeList) ? employeeList : []);
      const sharesData = sharesResponse.data;
      setLeadShares(Array.isArray(sharesData) ? sharesData : sharesData?.content || sharesData?.shares || []);
    } catch (err) {
      console.error("Failed to load access management data:", err);
      setAccessError(err.response?.data?.message || "Unable to load access management data.");
    } finally {
      setAccessLoading(false);
    }
  };

  const handleGrantAccess = async () => {
    if (!selectedEmployee) {
      setAccessError("Please select an employee.");
      return;
    }
    try {
      setAccessSubmitting(true);
      setAccessError("");
      setAccessSuccess("");
      await axiosInstance.post("/Leads/share", {
        leadId: lead.id,
        employeeId: selectedEmployee,
        accessLevel,
      });
      setAccessSuccess("Lead access successfully granted.");
      setSelectedEmployee("");
      await fetchLeadShares();
    } catch (err) {
      console.error("Failed to grant access:", err);
      setAccessError(err.response?.data?.message || "Unable to grant access.");
    } finally {
      setAccessSubmitting(false);
    }
  };

  const handleUpdateShare = async (share) => {
    const employeeId = typeof share.employee === "object" ? share.employee?.id : share.employeeId || share.employee;
    const shareId = share.id || `${lead.id}-${employeeId}`;
    const nextAccess = String(share.accessLevel || "VIEW").toUpperCase() === "VIEW" ? "EDIT" : "VIEW";

    if (!employeeId) {
      setAccessError("Could not determine the employee for this share.");
      return;
    }

    try {
      setUpdatingShareId(shareId);
      setAccessError("");
      setAccessSuccess("");
      await axiosInstance.patch(`/Leads/share/${lead.id}/${employeeId}`, {
        accessLevel: nextAccess,
      });
      setAccessSuccess(`Access updated to ${nextAccess}.`);
      await fetchLeadShares();
    } catch (err) {
      console.error("Failed to update lead share:", err);
      setAccessError(err.response?.data?.message || "Unable to update access.");
    } finally {
      setUpdatingShareId(null);
    }
  };

  const handleRemoveShare = async (share) => {
    const employeeId = typeof share.employee === "object" ? share.employee?.id : share.employeeId || share.employee;
    const shareId = share.id || `${lead.id}-${employeeId}`;

    if (!employeeId) {
      setAccessError("Could not determine the employee for this share.");
      return;
    }

    if (!window.confirm("Remove this employee's access to the lead?")) return;

    try {
      setDeletingShareId(shareId);
      setAccessError("");
      setAccessSuccess("");
      await axiosInstance.delete(`/Leads/share/${lead.id}/${employeeId}`);
      setAccessSuccess("Access removed successfully.");
      await fetchLeadShares();
    } catch (err) {
      console.error("Failed to remove lead share:", err);
      setAccessError(err.response?.data?.message || "Unable to remove access.");
    } finally {
      setDeletingShareId(null);
    }
  };
    const startEditing = () => {
    if (!lead) return;
    setForm(leadToForm(lead));
    setCustomRows(customFieldsToRows(lead.customFields));
    setFormError("");
    setSuccess("");
    setEditing(true);
  };

  const cancelEditing = () => {
    if (submitting) return;
    setEditing(false);
    setForm(null);
    setCustomRows([]);
    setFormError("");
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFormError("");
  };

  const updateRow = (rowId, field, value) => {
    setCustomRows((rows) =>
      rows.map((row) => row.id === rowId ? { ...row, [field]: value } : row)
    );
    setFormError("");
  };

  const addRow = () => {
    setCustomRows((rows) => [...rows, { id: nextRowId(), key: "", value: "" }]);
  };

  const removeRow = (rowId) => {
    setCustomRows((rows) => rows.filter((row) => row.id !== rowId));
  };

  const getPatchPayload = () => {
    if (!lead || !form) return {};
    const original = leadToForm(lead);
    const payload = {};

    EDITABLE_TEXT_FIELDS.forEach((key) => {
      const before = (original[key] ?? "").trim();
      const after = (form[key] ?? "").trim();
      if (before !== after) payload[key] = after;
    });

    if (original.visibility !== form.visibility) payload.visibility = form.visibility;
    if (Number(original.rating) !== Number(form.rating)) payload.rating = Number(form.rating);

    const nextCustomFields = rowsToCustomFields(customRows);
    if (!customFieldsEqual(lead.customFields, nextCustomFields)) {
      payload.customFields = nextCustomFields;
    }
    return payload;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!form.name.trim()) {
      setFormError("Please enter the lead's name.");
      return;
    }

    const keys = customRows.map((row) => row.key.trim().toLowerCase()).filter(Boolean);
    if (new Set(keys).size !== keys.length) {
      setFormError("Custom field names must be unique.");
      return;
    }

    const payload = getPatchPayload();
    if (!Object.keys(payload).length) {
      cancelEditing();
      return;
    }

    try {
      setSubmitting(true);
      const response = await axiosInstance.patch(`/Leads/${id}`, payload);
      if (response.data?.id) setLead(response.data);
      else await fetchLead();

      setEditing(false);
      setForm(null);
      setCustomRows([]);
      showSuccess("Lead updated successfully.");
    } catch (err) {
      console.error("Lead update failed:", err);
      setFormError(err.response?.data?.message || "Unable to update this lead. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const renderValue = ({ name, type = "text", placeholder = "", href }) => {
    if (editing) {
      return (
        <input
          type={type}
          name={name}
          value={form[name]}
          onChange={handleChange}
          placeholder={placeholder}
          disabled={submitting}
          className={FILLED_INPUT}
        />
      );
    }

    const value = lead?.[name];
    if (!value) return <Empty />;

    if (href) {
      return (
        <a
          href={href}
          className="inline-flex max-w-full items-center text-[#26352D] transition hover:text-[#008F68]"
          title={value}
        >
          <span className="truncate">{value}</span>
        </a>
      );
    }

    return <span className="block truncate" title={value}>{value}</span>;
  };

  if (loading && !lead) {
    return (
      <div className="flex h-[calc(100dvh-56px)] items-center justify-center bg-[#F3F5F0]">
        <div className="flex items-center gap-3 text-sm text-[#718075]">
          <RefreshCw size={18} className="animate-spin text-[#00A875}" />
          Loading lead...
        </div>
      </div>
    );
  }

  if (error && !lead) {
    return (
      <div className="flex h-[calc(100dvh-56px)] items-center justify-center bg-[#F3F5F0] px-6">
        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center">
          <p className="text-sm text-red-700">{error}</p>
          <div className="mt-4 flex items-center justify-center gap-3">
            <button
              onClick={() => navigate("/leads")}
              className="rounded-lg border border-[#DCE5DA] bg-white px-4 py-2 text-sm font-medium text-[#607266] transition hover:bg-[#EDF2EA]"
            >
              Back to leads
            </button>
            <button
              onClick={fetchLead}
              className="rounded-lg bg-[#17251F] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#263D32]"
            >
              Try again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!lead) return null;

  const customEntries = Object.entries(lead.customFields || {});
  const displayVisibility = editing ? form.visibility : lead.visibility;
  const displayRating = editing ? form.rating : Number(lead.rating) || 0;
  const displayName = editing ? form.name : lead.name;

  return (
    <form
      onSubmit={handleSave}
      className="hide-scrollbar relative z-0 h-[calc(100dvh-56px)] overflow-y-auto overscroll-contain bg-[#F3F5F0] text-[#26352D]"
    >
      <div className="sticky top-0 z-10 bg-[#F3F5F0]">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 border-b border-[#D8E1D6] px-6 py-2.5 sm:px-8 lg:px-10">
          <nav className="flex min-w-0 items-center gap-1.5 text-[13px]">
            <button
              type="button"
              onClick={() => navigate("/leads")}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[#718075] transition hover:bg-[#E8EEE7] hover:text-[#26352D]"
            >
              <ArrowLeft size={14} />
              Leads
            </button>
            <ChevronRight size={13} className="shrink-0 text-[#B9C4BA]" />
            <span className="truncate font-medium text-[#26352D]" title={lead.name}>
              {lead.name || "Unnamed Lead"}
            </span>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {editing ? (
              <>
                <button
                  type="button"
                  onClick={cancelEditing}
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[13px] font-medium text-[#607266] transition hover:bg-[#E8EEE7] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#17251F] px-4 py-1.5 text-[13px] font-semibold text-white transition hover:bg-[#263D32] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <LoaderCircle size={14} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Check size={14} />
                      Save changes
                    </>
                  )}
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={openAccessModal}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8E1D6] bg-white px-3.5 py-1.5 text-[13px] font-medium text-[#607266] transition hover:bg-[#E8EEE7] hover:text-[#26352D]"
                >
                  <Users size={14} />
                  Access
                </button>
                <button
                  type="button"
                  onClick={startEditing}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#008F68] px-4 py-1.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-[#007A59] hover:shadow-md active:scale-95"
                >
                  <Pencil size={14} />
                  Edit
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1400px] px-6 pb-12 pt-6 sm:px-8 lg:px-10">
        {success && (
          <div className="mb-5 flex items-center justify-between rounded-xl border border-[#B8DDC5] bg-[#E8F5EB] px-4 py-2.5 text-[13px] text-[#397052]">
            <span>{success}</span>
            <button
              type="button"
              onClick={() => setSuccess("")}
              className="rounded-lg p-1 transition hover:bg-[#D8EBDD]"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {formError && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-700">
            {String(formError)}
          </div>
        )}

        <header className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[#D3E1D3] bg-[#DCE8DA] text-lg font-semibold text-[#397052]">
            {getInitials(displayName)}
          </div>

          <div className="min-w-0 flex-1">
            {editing ? (
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Lead name"
                disabled={submitting}
                className="w-full max-w-md rounded-lg border border-transparent bg-[#E8EEE7] px-3 py-1.5 text-2xl font-semibold text-[#26352D] outline-none transition placeholder:text-[#A1ACA1] focus:border-[#00A875] focus:bg-white focus:ring-2 focus:ring-[#00A875]/10"
              />
            ) : (
              <div className="flex min-w-0 items-center gap-4">
                <h1
                  className="min-w-0 truncate text-2xl font-semibold tracking-tight text-[#26352D]"
                  title={lead.name}
                >
                  {lead.name || "Unnamed Lead"}
                </h1>

                <div className="flex shrink-0 items-center gap-1">
                  {SOCIALS.map(({ key, type, label, Icon, hover }) =>
                    lead[key] ? (
                      <a
                        key={key}
                        href={buildSocialUrl(type, lead[key])}
                        target="_blank"
                        rel="noreferrer"
                        title={`${label}: ${lead[key]}`}
                        aria-label={`Open ${label} profile`}
                        className={`flex h-8 w-8 items-center justify-center rounded-full text-[#7A8E80] transition hover:bg-[#E8EEE7] ${hover}`}
                      >
                        <Icon sx={{ fontSize: 19 }} />
                      </a>
                    ) : null
                  )}
                </div>
              </div>
            )}

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
              {editing ? (
                <div
                  role="tablist"
                  aria-label="Lead visibility"
                  className="inline-flex h-[30px] items-center rounded-xl border border-[#DCE5DA] bg-[#E8EEE7] p-0.5"
                >
                  {VISIBILITY_TABS.map(({ value, label, icon: Icon }) => {
                    const active = displayVisibility === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        disabled={submitting}
                        onClick={() => setForm((prev) => ({ ...prev, visibility: value }))}
                        className={`inline-flex h-full items-center gap-1.5 rounded-[10px] px-3 text-[13px] font-medium transition ${
                          active
                            ? "bg-white text-[#008F68] shadow-sm"
                            : "text-[#718075] hover:text-[#26352D]"
                        }`}
                      >
                        <Icon size={13} />
                        {label}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getVisibilityStyle(lead.visibility)}`}
                >
                  {String(lead.visibility).toUpperCase() === "PRIVATE" ? (
                    <Lock size={11} />
                  ) : (
                    <Globe size={11} />
                  )}
                  {formatVisibility(lead.visibility)}
                </span>
              )}

              <div className="flex items-center gap-2">
                <StarRating
                  value={displayRating}
                  size={15}
                  onChange={
                    editing && !submitting
                      ? (value) => setForm((prev) => ({ ...prev, rating: value }))
                      : undefined
                  }
                />
                <span className="text-xs text-[#89958A]">
                  {displayRating > 0 ? `${displayRating} / 5` : "Not rated"}
                </span>
              </div>

              <span className="text-xs text-[#89958A]">
                Added {formatDateOnly(lead.createdAt)}
              </span>
            </div>
          </div>
        </header>
                <div className="mt-10 grid grid-cols-1 gap-y-10 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-10 lg:pr-12">
            <section>
              <SectionTitle>Contact</SectionTitle>
              <div className="grid grid-cols-1 gap-x-10 gap-y-5 sm:grid-cols-3">
                <Field label="Phone" icon={<Phone size={12} />}>
                  {renderValue({
                    name: "phoneNumber",
                    placeholder: "+91",
                    href: lead.phoneNumber ? `tel:${lead.phoneNumber}` : null,
                  })}
                </Field>

                <Field label="Email" icon={<Mail size={12} />}>
                  {renderValue({
                    name: "emailId",
                    type: "email",
                    placeholder: "lead@company.com",
                    href: lead.emailId ? `mailto:${lead.emailId}` : null,
                  })}
                </Field>

                <Field label="Address" icon={<MapPin size={12} />}>
                  {renderValue({ name: "address", placeholder: "Lead address" })}
                </Field>
              </div>
            </section>

            {editing && (
              <section>
                <SectionTitle>Social</SectionTitle>
                <div className="grid grid-cols-1 gap-x-10 gap-y-5 sm:grid-cols-3">
                  {SOCIALS.map(({ key, label, placeholder, Icon }) => (
                    <Field
                      key={key}
                      label={label}
                      icon={<Icon sx={{ fontSize: 14 }} />}
                    >
                      {renderValue({ name: key, placeholder })}
                    </Field>
                  ))}
                </div>
              </section>
            )}

            <section>
              <SectionTitle
                action={
                  editing && (
                    <button
                      type="button"
                      onClick={addRow}
                      disabled={submitting}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#008F68] transition hover:bg-[#E0F3E7] disabled:opacity-50"
                    >
                      <Plus size={13} />
                      Add field
                    </button>
                  )
                }
              >
                Additional details
              </SectionTitle>

              {editing ? (
                customRows.length > 0 ? (
                  <div className="max-w-2xl space-y-2.5">
                    {customRows.map((row) => (
                      <div
                        key={row.id}
                        className="grid grid-cols-[1fr_1.4fr_auto] items-center gap-2.5"
                      >
                        <input
                          type="text"
                          value={row.key}
                          onChange={(e) => updateRow(row.id, "key", e.target.value)}
                          placeholder="Field name"
                          disabled={submitting}
                          className={FILLED_INPUT}
                        />

                        <input
                          type="text"
                          value={row.value}
                          onChange={(e) => updateRow(row.id, "value", e.target.value)}
                          placeholder="Value"
                          disabled={submitting}
                          className={FILLED_INPUT}
                        />

                        <button
                          type="button"
                          onClick={() => removeRow(row.id)}
                          disabled={submitting}
                          title="Remove field"
                          aria-label="Remove field"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#829084] transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[13px] text-[#A1ACA1]">
                    No additional details. Use “Add field” to create one.
                  </p>
                )
              ) : customEntries.length > 0 ? (
                <div className="grid grid-cols-1 gap-x-10 gap-y-5 sm:grid-cols-3">
                  {customEntries.map(([key, value]) => (
                    <Field key={key} label={humanizeKey(key)}>
                      {value === "" || value == null ? (
                        <Empty />
                      ) : (
                        <span className="block truncate" title={String(value)}>
                          {String(value)}
                        </span>
                      )}
                    </Field>
                  ))}
                </div>
              ) : (
                <p className="text-[13px] text-[#A1ACA1]">No additional details.</p>
              )}
            </section>

            <section>
              <SectionTitle>Notes</SectionTitle>
              {editing ? (
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  placeholder="Add notes about this lead..."
                  rows={5}
                  disabled={submitting}
                  className={NOTES_INPUT}
                />
              ) : lead.notes ? (
                <div className="flex items-start gap-3 rounded-xl border border-[#EBDDA3] bg-[#FFF8DC] px-4 py-3.5">
                  <StickyNote size={15} className="mt-1 shrink-0 text-[#C9A92B]" />
                  <p className="whitespace-pre-wrap text-[13px] leading-6 text-[#5C4B14]">
                    {lead.notes}
                  </p>
                </div>
              ) : (
                <p className="text-[13px] text-[#A1ACA1]">No notes yet.</p>
              )}
            </section>
          </div>

          <aside className="min-w-0 space-y-10 lg:border-l lg:border-[#D8E1D6] lg:pl-10">
            <PersonBlock label="Owner" person={lead.owner} />
            <PersonBlock label="Created by" person={lead.createdBy} />

            <section>
              <SectionTitle>Record</SectionTitle>
              <div className="space-y-4">
                <Field label="Created">{formatDateTime(lead.createdAt)}</Field>
                <Field label="Last updated">{formatDateTime(lead.updatedAt)}</Field>
              </div>
            </section>
          </aside>
        </div>
      </div>

      {accessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6 backdrop-blur-[2px]">
          <div className="max-h-[90vh] w-full max-w-xl overflow-hidden rounded-2xl border border-[#D8E1D6] bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#E4EAE2] px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E0F3E7] text-[#008F68]">
                  <ShieldCheck size={18} />
                </div>

                <div>
                  <h2 className="text-sm font-semibold text-[#26352D]">
                    Manage access
                  </h2>
                  <p className="mt-0.5 text-xs text-[#89958A]">
                    Manage employees who can access this lead
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAccessModal(false)}
                className="rounded-lg p-1.5 text-[#829084] transition hover:bg-[#E8EEE7] hover:text-[#26352D]"
                aria-label="Close access modal"
              >
                <X size={17} />
              </button>
            </div>

            <div className="max-h-[calc(90vh-72px)] space-y-5 overflow-y-auto px-5 py-5">
              {accessError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {accessError}
                </div>
              )}

              {accessSuccess && (
                <div className="rounded-lg border border-[#B8DDC5] bg-[#E8F5EB] px-3 py-2 text-xs text-[#397052]">
                  {accessSuccess}
                </div>
              )}

              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#89958A]">
                    Currently shared with
                  </h3>
                  <span className="rounded-full bg-[#E8EEE7] px-2 py-0.5 text-[10px] font-semibold text-[#607266]">
                    {leadShares.length} {leadShares.length === 1 ? "employee" : "employees"}
                  </span>
                </div>

                {accessLoading ? (
                  <div className="flex items-center justify-center gap-2 rounded-xl border border-[#D8E1D6] bg-[#F7F9F6] px-3 py-6 text-sm text-[#718075]">
                    <LoaderCircle size={15} className="animate-spin" />
                    Loading access...
                  </div>
                ) : leadShares.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#D8E1D6] bg-[#F7F9F6] px-4 py-6 text-center text-xs text-[#89958A]">
                    This lead hasn't been shared with anyone yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {leadShares.map((share) => {
                      const employeeId =
                        typeof share.employee === "object"
                          ? share.employee?.id
                          : share.employeeId || share.employee;

                      const employee =
                        typeof share.employee === "object"
                          ? share.employee
                          : employees.find((item) => item.id === employeeId);

                      const employeeName =
                        employee?.name || employee?.emailId || "Employee";

                      const shareKey = share.id || `${lead.id}-${employeeId}`;
                      const currentLevel = String(share.accessLevel || "VIEW").toUpperCase();
                      const busy =
                        updatingShareId === shareKey ||
                        deletingShareId === shareKey;

                      return (
                        <div
                          key={shareKey}
                          className="flex items-center gap-3 rounded-xl border border-[#E4EAE2] bg-white px-3 py-3"
                        >
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8EEE7] text-xs font-semibold text-[#397052]">
                            {getInitials(employeeName)}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-[#26352D]">
                              {employeeName}
                            </p>
                            {employee?.designation && (
                              <p className="truncate text-[10px] text-[#89958A]">
                                {formatDesignation(employee.designation)}
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleUpdateShare(share)}
                            title={`Change to ${currentLevel === "VIEW" ? "EDIT" : "VIEW"}`}
                            className={`rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold transition disabled:opacity-50 ${
                              currentLevel === "EDIT"
                                ? "border-[#B8DDC5] bg-[#E8F5EB] text-[#397052] hover:bg-[#DDF0E2]"
                                : "border-[#D8E1D6] bg-[#F7F9F6] text-[#607266] hover:bg-[#E8EEE7]"
                            }`}
                          >
                            {updatingShareId === shareKey ? (
                              <LoaderCircle size={12} className="animate-spin" />
                            ) : (
                              currentLevel
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleRemoveShare(share)}
                            title="Remove access"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#829084] transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                          >
                            {deletingShareId === shareKey ? (
                              <LoaderCircle size={13} className="animate-spin" />
                            ) : (
                              <Trash2 size={14} />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="border-t border-[#E4EAE2] pt-4">
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#89958A]">
                  Share with another employee
                </h3>

                <div className="space-y-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#607266]">
                      Employee
                    </label>

                    {accessLoading ? (
                      <div className="text-xs text-[#89958A]">Loading employees...</div>
                    ) : (
                      <select
                        value={selectedEmployee}
                        onChange={(e) => setSelectedEmployee(e.target.value)}
                        className="w-full rounded-lg border border-[#D8E1D6] bg-white px-3 py-2.5 text-sm text-[#26352D] outline-none focus:border-[#00A875] focus:ring-2 focus:ring-[#00A875]/10"
                      >
                        <option value="">Select an employee</option>

                        {employees
                          .filter(
                            (employee) =>
                              employee.id !== lead?.owner?.id &&
                              !leadShares.some((share) => {
                                const existingId =
                                  typeof share.employee === "object"
                                    ? share.employee?.id
                                    : share.employeeId || share.employee;

                                return existingId === employee.id;
                              })
                          )
                          .map((employee) => (
                            <option key={employee.id} value={employee.id}>
                              {employee.name || employee.emailId || "Unnamed employee"}
                              {employee.designation
                                ? ` — ${formatDesignation(employee.designation)}`
                                : ""}
                            </option>
                          ))}
                      </select>
                    )}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#607266]">
                      Permission level
                    </label>

                    <div className="grid grid-cols-2 gap-2">
                      {[
                        {
                          value: "VIEW",
                          title: "View only",
                          description: "Can view this lead",
                          icon: Globe,
                        },
                        {
                          value: "EDIT",
                          title: "Can edit",
                          description: "View and edit this lead",
                          icon: Pencil,
                        },
                      ].map(({ value, title, description, icon: Icon }) => {
                        const active = accessLevel === value;

                        return (
                          <button
                            key={value}
                            type="button"
                            onClick={() => setAccessLevel(value)}
                            className={`rounded-xl border p-3 text-left transition ${
                              active
                                ? "border-[#00A875] bg-[#E8F5EB] ring-2 ring-[#00A875]/10"
                                : "border-[#D8E1D6] bg-white hover:bg-[#F7F9F6]"
                            }`}
                          >
                            <Icon
                              size={16}
                              className={active ? "text-[#008F68]" : "text-[#829084]"}
                            />

                            <p
                              className={`mt-2 text-xs font-semibold ${
                                active ? "text-[#008F68]" : "text-[#26352D]"
                              }`}
                            >
                              {title}
                            </p>

                            <p className="mt-0.5 text-[10px] text-[#89958A]">
                              {description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setAccessModal(false)}
                      className="rounded-lg px-3.5 py-2 text-xs font-medium text-[#607266] transition hover:bg-[#E8EEE7]"
                    >
                      Close
                    </button>

                    <button
                      type="button"
                      onClick={handleGrantAccess}
                      disabled={
                        accessSubmitting ||
                        accessLoading ||
                        !selectedEmployee
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#008F68] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#007A59] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {accessSubmitting ? (
                        <LoaderCircle size={14} className="animate-spin" />
                      ) : (
                        <UserPlus size={14} />
                      )}

                      {accessSubmitting ? "Granting..." : "Grant access"}
                    </button>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      )}
    </form>
  );
};

export default LeadDetailPage;