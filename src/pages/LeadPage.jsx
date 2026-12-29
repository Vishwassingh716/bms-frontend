import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Target,
  Plus,
  X,
  Globe,
  Lock,
  SlidersHorizontal,
  UserRound,
  Check,
} from "lucide-react";

import axiosInstance from "../api/axiosInstance";

import CreateLeadModal from "../models/CreateLeadModal";

const PAGE_SIZE = 20;

const VISIBILITY_TABS = [
  { value: "PUBLIC", label: "Public", icon: Globe },
  { value: "PRIVATE", label: "Private", icon: Lock },
];

const GRID_COLUMNS =
  "grid-cols-[240px_160px_230px_170px_170px_170px_240px_180px_110px_200px_200px_180px_240px]";

// --------------------------------------------------
// Helpers
// --------------------------------------------------

// Works whether the API returns a nested object ({ name, designation })
// or { firstName, lastName, designation }, or just a plain string.
const getPerson = (person) => {
  if (!person) return { name: "", designation: "" };

  if (typeof person === "string") return { name: person, designation: "" };

  const name =
    person.name ||
    `${person.firstName || ""} ${person.lastName || ""}`.trim() ||
    person.fullName ||
    "";

  return { name, designation: person.designation || "" };
};

// "SALES_EXECUTIVE" -> "Sales Executive"
const formatDesignation = (value) => {
  if (!value) return "";

  return String(value)
    .replace(/[_-]+/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const getInitials = (name) => {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) return "L";

  return (parts[0][0] + (parts[1]?.[0] || "")).toUpperCase();
};

const formatLeadName = (lead) =>
  `${lead.firstName || ""} ${lead.lastName || ""}`.trim() ||
  lead.name ||
  "Unnamed Lead";

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Normalise a lead's visibility so "private", "Private" and "PRIVATE" all match.
// Leads with no visibility value are treated as PUBLIC.
const getLeadVisibility = (lead) =>
  String(lead?.visibility || "PUBLIC")
    .trim()
    .toUpperCase();

const getVisibilityStyle = (visibility) =>
  String(visibility || "").toUpperCase() === "PRIVATE"
    ? "bg-[#FFF4DB] text-[#A66B12] border-[#F0D69B]"
    : "bg-[#E0F3E7] text-[#27804B] border-[#B8DDC5]";

const formatVisibility = (visibility) => {
  if (!visibility) return "—";

  const value = String(visibility);

  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
};

// --------------------------------------------------
// Person cell: name with designation as a caption below
// --------------------------------------------------

const PersonCell = ({ person }) => {
  const { name, designation } = getPerson(person);

  if (!name) {
    return <span className="text-sm text-[#5D7465]">—</span>;
  }

  const readableDesignation = formatDesignation(designation);

  return (
    <div className="min-w-0 py-2 pr-4">
      <p
        className="truncate text-sm font-semibold leading-5 text-[#26352D]"
        title={name}
      >
        {name}
      </p>

      {readableDesignation && (
        <p
          className="truncate text-[11px] font-normal leading-4 text-[#89958A]"
          title={readableDesignation}
        >
          {readableDesignation}
        </p>
      )}
    </div>
  );
};

const LeadPage = () => {
  const navigate = useNavigate();

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [leads, setLeads] = useState([]);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");

  const [visibility, setVisibility] = useState("PUBLIC");
  const [ownerFilter, setOwnerFilter] = useState("ALL");
  const [ownerMenuOpen, setOwnerMenuOpen] = useState(false);

  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const ownerMenuRef = useRef(null);

  // --------------------------------------------------
  // Fetch leads
  // --------------------------------------------------

  const fetchLeads = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axiosInstance.get("/Leads/list", {
        params: {
          page,
          size: PAGE_SIZE,
          // Sent in case the backend supports it. The visibility tab is also
          // enforced on the client below, so it works either way.
          visibility,
        },
      });

      const data = response.data;

      setLeads(data.content || []);
      setTotalPages(data.totalPages || 0);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      console.error("Failed to fetch leads:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load leads. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, visibility]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  // Close owner dropdown on outside click
  useEffect(() => {
    if (!ownerMenuOpen) return;

    const handleClick = (e) => {
      if (ownerMenuRef.current && !ownerMenuRef.current.contains(e.target)) {
        setOwnerMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [ownerMenuOpen]);

  // --------------------------------------------------
  // Public / Private filter (client side)
  // --------------------------------------------------

  const visibilityLeads = useMemo(
    () => leads.filter((lead) => getLeadVisibility(lead) === visibility),
    [leads, visibility],
  );

  // --------------------------------------------------
  // Owners (derived from the leads in the selected tab)
  // --------------------------------------------------

  const owners = useMemo(() => {
    const names = new Set();

    visibilityLeads.forEach((lead) => {
      const { name } = getPerson(lead.owner);
      if (name) names.add(name);
    });

    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [visibilityLeads]);

  // --------------------------------------------------
  // Search + owner filter (client side, current page)
  // --------------------------------------------------

  const filteredLeads = useMemo(() => {
    const query = search.trim().toLowerCase();

    return visibilityLeads.filter((lead) => {
      const owner = getPerson(lead.owner);
      const createdBy = getPerson(lead.createdBy);

      if (ownerFilter !== "ALL" && owner.name !== ownerFilter) return false;

      if (!query) return true;

      return [
        lead.firstName,
        lead.lastName,
        lead.name,
        lead.companyName,
        lead.phoneNumber,
        lead.emailId,
        lead.instagramId,
        lead.linkedinId,
        lead.twitterId,
        lead.address,
        lead.notes,
        lead.visibility,
        owner.name,
        formatDesignation(owner.designation),
        createdBy.name,
        formatDesignation(createdBy.designation),
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(query),
      );
    });
  }, [visibilityLeads, search, ownerFilter]);

  // --------------------------------------------------
  // Handlers
  // --------------------------------------------------

  const handleRefresh = () => {
    setSearch("");
    setOwnerFilter("ALL");

    if (page === 0) {
      fetchLeads();
    } else {
      setPage(0);
    }
  };

  const handleVisibilityChange = (value) => {
    if (value === visibility) return;

    setVisibility(value);
    setOwnerFilter("ALL");
    setPage(0);
  };

  const handlePageChange = (newPage) => {
    if (newPage < 0 || newPage >= totalPages || loading) return;

    setPage(newPage);
  };

  const handleOpenLead = (lead) => {
    if (!lead?.id) return;

    navigate(`/leads/${lead.id}`);
  };

  const handleOpenFilters = () => {
    // TODO: open advanced filters
  };

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="h-[calc(100dvh-56px)] overflow-hidden bg-[#F3F5F0] px-6 py-5 text-[#26352D] sm:px-8 lg:px-10">
      <CreateLeadModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onCreated={(newLead) => {
          console.log("Created lead:", newLead);

          // Refresh the leads list
          fetchLeads();
        }}
      />

      <div className="mx-auto flex h-full min-h-0 max-w-[1600px] flex-col">
        {/* Toolbar */}
        <div className="mb-5 flex shrink-0 flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: search + actions */}
          <div className="flex w-full max-w-[600px] items-center gap-3">
            <div className="flex h-[34px] flex-1 items-center gap-3 rounded-full border border-[#DCE5DA] bg-[#E8EEE7] px-5 transition focus-within:border-[#00A875] focus-within:ring-2 focus-within:ring-[#00A875]/10">
              <Search size={20} className="shrink-0 text-[#829184]" />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search leads"
                className="w-full bg-transparent text-sm text-[#26352D] outline-none placeholder:text-[#89958A]"
              />

              {search && (
                <button
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="shrink-0 text-[#829184] transition hover:text-[#26352D]"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {/* Refresh */}
            <button
              onClick={handleRefresh}
              disabled={loading}
              title="Refresh leads"
              aria-label="Refresh leads"
              className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border border-[#DCE5DA] bg-[#E8EEE7] text-[#52745E] transition hover:border-[#00A875] hover:bg-[#DCEADF] disabled:opacity-50"
            >
              <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            </button>

            {/* Add lead */}
            <button
              onClick={() => setCreateModalOpen(true)}
              title="Add lead"
              aria-label="Add lead"
              className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl bg-[#008F68] text-white shadow-sm transition-all hover:bg-[#007A59] hover:shadow-md active:scale-95"
            >
              <Plus size={20} strokeWidth={2} />
            </button>

            {/* Filters */}
            <button
              onClick={handleOpenFilters}
              title="Filters"
              aria-label="Filters"
              className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl border border-[#DCE5DA] bg-[#E8EEE7] text-[#52745E] transition hover:border-[#00A875] hover:bg-[#DCEADF]"
            >
              <SlidersHorizontal size={17} />
            </button>
          </div>

          {/* Right: visibility toggle + owner */}
          <div className="flex items-center gap-3">
            {/* Public | Private */}
            <div
              role="tablist"
              aria-label="Lead visibility"
              className="inline-flex h-[34px] items-center rounded-xl border border-[#DCE5DA] bg-[#E8EEE7] p-0.5"
            >
              {VISIBILITY_TABS.map(({ value, label, icon: Icon }) => {
                const active = visibility === value;

                return (
                  <button
                    key={value}
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleVisibilityChange(value)}
                    className={`inline-flex h-full items-center gap-1.5 rounded-[10px] px-3.5 text-sm font-medium transition ${
                      active
                        ? "bg-white text-[#008F68] shadow-sm"
                        : "text-[#718075] hover:text-[#26352D]"
                    }`}
                  >
                    <Icon size={14} />
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Owner filter */}
            <div className="relative" ref={ownerMenuRef}>
              <button
                onClick={() => setOwnerMenuOpen((open) => !open)}
                aria-haspopup="listbox"
                aria-expanded={ownerMenuOpen}
                className="inline-flex h-[34px] max-w-[200px] items-center gap-2 rounded-xl border border-[#DCE5DA] bg-[#E8EEE7] px-3.5 text-sm font-medium text-[#405749] transition hover:border-[#00A875]"
              >
                <UserRound size={15} className="shrink-0 text-[#829184]" />

                <span className="truncate">
                  {ownerFilter === "ALL" ? "Owner" : ownerFilter}
                </span>

                <ChevronDown
                  size={15}
                  className={`shrink-0 text-[#829184] transition ${
                    ownerMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {ownerMenuOpen && (
                <div
                  role="listbox"
                  className="absolute right-0 top-[calc(100%+6px)] z-40 max-h-64 w-56 overflow-y-auto rounded-xl border border-[#DCE5DA] bg-[#F8FAF6] py-1 shadow-xl"
                >
                  {["ALL", ...owners].map((owner) => {
                    const selected = ownerFilter === owner;

                    return (
                      <button
                        key={owner}
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          setOwnerFilter(owner);
                          setOwnerMenuOpen(false);
                        }}
                        className="flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-sm text-[#405749] transition hover:bg-[#E8EEE7]"
                      >
                        <span className="truncate">
                          {owner === "ALL" ? "All owners" : owner}
                        </span>

                        {selected && (
                          <Check
                            size={15}
                            className="shrink-0 text-[#008F68]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Table card */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl">
          <div
            className="min-h-0 flex-1 overflow-auto hide-scrollbar overscroll-contain"
            onWheel={(e) => {
              if (e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                e.currentTarget.scrollLeft += e.deltaY;
              }
            }}
          >
            <div className="min-w-[2540px] ">
              {/* Table header */}
              <div
                className={`sticky top-0 z-20 grid ${GRID_COLUMNS} items-center px-5 py-4 text-sm font-medium text-[#718075] bg-[#F3F5F0]`}
              >
                <div className="sticky left-0 z-30 -ml-5 bg-[#F3F5F0] pl-5">
                  Name
                </div>
                <div>Phone number</div>
                <div>Email id</div>
                <div>Instagram</div>
                <div>LinkedIn</div>
                <div>Twitter / X</div>
                <div>Address</div>
                <div>Company</div>
                <div>Visibility</div>
                <div>Owner</div>
                <div>Created by</div>
                <div>Created at</div>
                <div>Notes</div>
              </div>

              {/* Loading */}
              {loading && (
                <div className="flex min-h-48 items-center justify-center">
                  <div className="sticky left-1/2 flex items-center gap-3 text-sm text-[#718075]">
                    <RefreshCw
                      size={18}
                      className="animate-spin text-[#00A875]"
                    />
                    Loading leads...
                  </div>
                </div>
              )}

              {/* Error */}
              {!loading && error && (
                <div className="m-5 rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center">
                  <p className="text-sm text-red-700">{error}</p>

                  <button
                    onClick={fetchLeads}
                    className="mt-4 rounded-lg bg-[#17251F] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#263D32]"
                  >
                    Try again
                  </button>
                </div>
              )}

              {/* Rows */}
              {!loading && !error && (
                <>
                  {filteredLeads.length > 0 ? (
                    filteredLeads.map((lead, index) => {
                      const name = formatLeadName(lead);
                      const rowBg =
                        index % 2 === 0 ? "bg-[#E8EEE7]" : "bg-[#F3F5F0]";

                      return (
                        <div
                          key={lead.id ?? index}
                          role="link"
                          tabIndex={0}
                          aria-label={`Open lead ${name}`}
                          onClick={() => handleOpenLead(lead)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleOpenLead(lead);
                          }}
                          className={`group grid ${GRID_COLUMNS} cursor-pointer items-center border-b border-[#E8EEE7] px-5 outline-none transition-colors last:border-b-0 hover:bg-[#DCE8DA] focus-visible:bg-[#DCE8DA] ${rowBg}`}
                        >
                          {/* Name (sticky) */}
                          <div
                            className={`sticky left-0 z-10 -ml-5 flex h-full min-h-[58px] min-w-0 items-center gap-3 pl-5 pr-2 transition-colors group-hover:bg-[#DCE8DA] group-focus-visible:bg-[#DCE8DA] ${rowBg}`}
                          >
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#D3E1D3] bg-[#DCE8DA] text-xs font-semibold text-[#397052]">
                              {getInitials(name)}
                            </div>

                            <span
                              className="min-w-0 flex-1 truncate text-sm font-medium text-[#26352D]"
                              title={name}
                            >
                              {name}
                            </span>
                          </div>

                          {/* Phone */}
                          <div
                            className="truncate pr-4 text-sm text-[#5D7465]"
                            title={lead.phoneNumber}
                          >
                            {lead.phoneNumber || "—"}
                          </div>

                          {/* Email */}
                          <div
                            className="truncate pr-4 text-sm text-[#5D7465]"
                            title={lead.emailId}
                          >
                            {lead.emailId || "—"}
                          </div>

                          {/* Instagram */}
                          <div
                            className="truncate pr-4 text-sm text-[#5D7465]"
                            title={lead.instagramId}
                          >
                            {lead.instagramId || "—"}
                          </div>

                          {/* LinkedIn */}
                          <div
                            className="truncate pr-4 text-sm text-[#5D7465]"
                            title={lead.linkedinId}
                          >
                            {lead.linkedinId || "—"}
                          </div>

                          {/* Twitter / X */}
                          <div
                            className="truncate pr-4 text-sm text-[#5D7465]"
                            title={lead.twitterId}
                          >
                            {lead.twitterId || "—"}
                          </div>

                          {/* Address */}
                          <div
                            className="truncate pr-4 text-sm text-[#5D7465]"
                            title={lead.address}
                          >
                            {lead.address || "—"}
                          </div>

                          {/* Company */}
                          <div
                            className="truncate pr-4 text-sm text-[#5D7465]"
                            title={lead.companyName}
                          >
                            {lead.companyName || "—"}
                          </div>

                          {/* Visibility */}
                          <div>
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold tracking-wide ${getVisibilityStyle(
                                lead.visibility,
                              )}`}
                            >
                              {formatVisibility(lead.visibility)}
                            </span>
                          </div>

                          {/* Owner: name + designation caption */}
                          <PersonCell person={lead.owner} />

                          {/* Created by: name + designation caption */}
                          <PersonCell person={lead.createdBy} />

                          {/* Created at */}
                          <div
                            className="truncate pr-4 text-sm text-[#829084]"
                            title={lead.createdAt}
                          >
                            {formatDate(lead.createdAt)}
                          </div>

                          {/* Notes */}
                          <div
                            className="truncate pr-4 text-sm text-[#5D7465]"
                            title={lead.notes}
                          >
                            {lead.notes || "—"}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="sticky left-0 py-16 text-center">
                      <div className="mx-auto w-[min(100vw-8rem,32rem)]">
                        <Target size={26} className="mx-auto text-[#A1AEA2]" />

                        <p className="mt-3 text-sm font-medium text-[#526458]">
                          {search || ownerFilter !== "ALL"
                            ? "No leads found"
                            : `No ${visibility.toLowerCase()} leads yet`}
                        </p>

                        <p className="mt-1 text-xs text-[#929D93]">
                          {search || ownerFilter !== "ALL"
                            ? "Try another name, company, email, phone or owner."
                            : "Add a lead to get started."}
                        </p>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Footer: count + pagination */}
        {!loading && !error && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 px-2 py-4">
            <p className="text-sm text-[#829084]">
              <span className="font-semibold text-[#405749]">
                {filteredLeads.length}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-[#405749]">
                {totalElements}
              </span>
            </p>

            <div className="flex items-center gap-3">
              <button
                onClick={() => handlePageChange(page - 1)}
                disabled={page <= 0 || loading}
                aria-label="Previous page"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE5DA] bg-white text-[#52705C] transition hover:border-[#00A875] hover:bg-[#EDF5ED] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
              </button>

              <span className="min-w-12 text-center text-sm font-medium text-[#526458]">
                {totalPages === 0 ? 0 : page + 1} / {totalPages}
              </span>

              <button
                onClick={() => handlePageChange(page + 1)}
                disabled={page + 1 >= totalPages || loading}
                aria-label="Next page"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE5DA] bg-white text-[#52705C] transition hover:border-[#00A875] hover:bg-[#EDF5ED] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LeadPage;