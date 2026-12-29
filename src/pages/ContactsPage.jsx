import { useCallback, useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Users,
  Plus,
  X,
  Mail,
  User,
  Building2,
  Phone,
  MapPin,
  FileText,
  LoaderCircle,
  UserPlus,
  Pencil,
} from "lucide-react";

import axiosInstance from "../api/axiosInstance";

const PAGE_SIZE = 20;

const CONTACT_TYPES = ["LEAD", "VENDOR", "COMPANY", "VIP"];

const INITIAL_FORM = {
  firstName: "",
  lastName: "",
  companyName: "",
  designation: "",
  emailId: "",
  phoneNumber: "",
  instagramId: "",
  linkedinId: "",
  twitterId: "",
  address: "",
  type: "LEAD",
  notes: "",
};

const GRID_COLUMNS =
  "grid-cols-[240px_180px_160px_150px_220px_170px_180px_180px_240px_110px_260px_240px]";

const ContactsPage = () => {
  const [contacts, setContacts] = useState([]);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");

  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [formError, setFormError] = useState("");

  const [editingContact, setEditingContact] = useState(null);

  const [form, setForm] = useState(INITIAL_FORM);

  // Store the original form values for PATCH comparison
  const [originalForm, setOriginalForm] = useState(null);

  // --------------------------------------------------
  // Fetch contacts
  // --------------------------------------------------

  const fetchContacts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axiosInstance.get("/contact/list", {
        params: {
          page,
          size: PAGE_SIZE,
        },
      });

      const data = response.data;

      setContacts(data.content || []);
      setTotalPages(data.totalPages || 0);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      console.error("Failed to fetch contacts:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load contacts. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  // --------------------------------------------------
  // Search
  // --------------------------------------------------

  const filteredContacts = contacts.filter((contact) => {
    const query = search.trim().toLowerCase();

    if (!query) return true;

    return [
      contact.firstName,
      contact.lastName,
      contact.companyName,
      contact.designation,
      contact.emailId,
      contact.phoneNumber,
      contact.instagramId,
      contact.linkedinId,
      contact.twitterId,
      contact.address,
      contact.type,
      contact.notes,
      contact.createdAt,
    ].some((value) => String(value || "").toLowerCase().includes(query));
  });

  useEffect(() => {
    setPage(0);
  }, [search]);

  // --------------------------------------------------
  // Helpers
  // --------------------------------------------------

  const getInitial = (firstName, lastName) => {
    const first = firstName?.trim()?.charAt(0) || "";
    const last = lastName?.trim()?.charAt(0) || "";

    return (first + last).toUpperCase() || "C";
  };

  const formatName = (contact) => {
    return (
      `${contact.firstName || ""} ${contact.lastName || ""}`.trim() ||
      "Unnamed Contact"
    );
  };

  const formatType = (type) => {
    if (!type) return "Unknown";

    return type.charAt(0) + type.slice(1).toLowerCase();
  };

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

  const getTypeStyle = (type) => {
    switch (type?.toUpperCase()) {
      case "LEAD":
        return "bg-[#E0F3E7] text-[#27804B] border-[#B8DDC5]";

      case "VENDOR":
        return "bg-[#E5EDFA] text-[#4773A8] border-[#C6D8EF]";

      case "COMPANY":
        return "bg-[#F0E8FA] text-[#8658A8] border-[#DDC9EF]";

      case "VIP":
        return "bg-[#FFF4DB] text-[#A66B12] border-[#F0D69B]";

      default:
        return "bg-[#ECEFED] text-[#718075] border-[#DCE5DA]";
    }
  };

  // --------------------------------------------------
  // Form handling
  // --------------------------------------------------

  const handleFormChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setFormError("");
  };

  const openCreateModal = () => {
    setEditingContact(null);
    setForm(INITIAL_FORM);
    setOriginalForm(null);
    setFormError("");
    setModalOpen(true);
  };

  // Open edit modal
  const handleEditContact = (contact) => {
    const contactForm = {
      firstName: contact.firstName || "",
      lastName: contact.lastName || "",
      companyName: contact.companyName || "",
      designation: contact.designation || "",
      emailId: contact.emailId || "",
      phoneNumber: contact.phoneNumber || "",
      instagramId: contact.instagramId || "",
      linkedinId: contact.linkedinId || "",
      twitterId: contact.twitterId || "",
      address: contact.address || "",
      type: contact.type || "LEAD",
      notes: contact.notes || "",
    };

    setEditingContact(contact);
    setForm(contactForm);

    // Snapshot of the original data for delta comparison
    setOriginalForm({ ...contactForm });

    setFormError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (submitting) return;

    setModalOpen(false);
    setEditingContact(null);
    setForm(INITIAL_FORM);
    setOriginalForm(null);
    setFormError("");
  };

  // --------------------------------------------------
  // Build PATCH payload containing only changed fields
  // --------------------------------------------------

  const getPatchPayload = () => {
    if (!originalForm) return {};

    const patchPayload = {};

    Object.keys(INITIAL_FORM).forEach((key) => {
      const originalValue = originalForm[key] ?? "";
      const currentValue = form[key] ?? "";

      // Text fields compare trimmed values
      const normalizedOriginal =
        typeof originalValue === "string"
          ? originalValue.trim()
          : originalValue;

      const normalizedCurrent =
        typeof currentValue === "string"
          ? currentValue.trim()
          : currentValue;

      if (normalizedOriginal !== normalizedCurrent) {
        patchPayload[key] = normalizedCurrent;
      }
    });

    return patchPayload;
  };

  // --------------------------------------------------
  // Create or update contact
  // --------------------------------------------------

  const handleCreateContact = async (e) => {
    e.preventDefault();

    setFormError("");
    setSuccess("");

    if (!form.firstName.trim()) {
      setFormError("Please enter the contact's first name.");
      return;
    }

    if (!form.emailId.trim()) {
      setFormError("Please enter the contact's email.");
      return;
    }

    try {
      setSubmitting(true);

      if (editingContact) {
        const patchPayload = getPatchPayload();

        // No actual changes
        if (Object.keys(patchPayload).length === 0) {
          closeModal();
          return;
        }

        // PATCH only changed fields
        await axiosInstance.patch(
          `/contact/${editingContact.id}`,
          patchPayload
        );

        setSuccess("Contact updated successfully.");
      } else {
        // Full payload is appropriate for CREATE
        const payload = {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          companyName: form.companyName.trim(),
          designation: form.designation.trim(),
          emailId: form.emailId.trim(),
          phoneNumber: form.phoneNumber.trim(),
          instagramId: form.instagramId.trim(),
          linkedinId: form.linkedinId.trim(),
          twitterId: form.twitterId.trim(),
          address: form.address.trim(),
          type: form.type,
          notes: form.notes.trim(),
        };

        await axiosInstance.post("/contact/create", payload);

        setSuccess("Contact created successfully.");
      }

      setModalOpen(false);
      setEditingContact(null);
      setForm(INITIAL_FORM);
      setOriginalForm(null);

      if (!editingContact && page !== 0) {
        setPage(0);
      } else {
        await fetchContacts();
      }
    } catch (err) {
      console.error("Contact save failed:", err);

      setFormError(
        err.response?.data?.message ||
          `Unable to ${editingContact ? "update" : "create"} contact. Please try again.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  // --------------------------------------------------
  // Pagination / refresh
  // --------------------------------------------------

  const handleRefresh = () => {
    setSearch("");
    setPage(0);
    setSuccess("");

    if (page === 0) {
      fetchContacts();
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage < 0 || newPage >= totalPages || loading) return;

    setPage(newPage);
  };

  // --------------------------------------------------
  // Reusable form field
  // --------------------------------------------------

  const renderField = ({
    label,
    name,
    icon: Icon,
    type = "text",
    placeholder = "",
    required = false,
  }) => (
    <div>
      <label className="mb-2 block text-sm font-medium text-[#405749]">
        {label}
      </label>

      <div className="flex h-11 items-center gap-3 rounded-xl border border-[#DCE5DA] bg-white px-3 transition focus-within:border-[#00A875] focus-within:ring-2 focus-within:ring-[#00A875]/10">
        {Icon && <Icon size={16} className="shrink-0 text-[#91A092]" />}

        <input
          type={type}
          name={name}
          value={form[name]}
          onChange={handleFormChange}
          placeholder={placeholder}
          required={required}
          disabled={submitting}
          className="w-full bg-transparent text-sm text-[#26352D] outline-none placeholder:text-[#A1ACA1]"
        />
      </div>
    </div>
  );

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="h-[calc(100dvh-56px)] overflow-hidden bg-[#F3F5F0] px-6 py-5 text-[#26352D] sm:px-8 lg:px-10">
      <div className="mx-auto flex h-full min-h-0 max-w-[1600px] flex-col">

        {/* Success message */}
        {success && (
          <div className="mb-4 flex shrink-0 items-center justify-between rounded-xl border border-[#B8DDC5] bg-[#E8F5EB] px-4 py-3 text-sm text-[#397052]">
            <span>{success}</span>

            <button
              onClick={() => setSuccess("")}
              className="rounded-lg p-1 transition hover:bg-[#D8EBDD]"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* Search and actions */}
        <div className="mb-5 flex shrink-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex w-full max-w-[600px] items-center gap-3">
            {/* Search */}
            <div className="flex h-[34px] flex-1 items-center gap-3 rounded-full border border-[#DCE5DA] bg-[#E8EEE7] px-5 transition focus-within:border-[#00A875] focus-within:ring-2 focus-within:ring-[#00A875]/10">
              <Search size={20} className="shrink-0 text-[#829184]" />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search contacts"
                className="w-full bg-transparent text-sm text-[#26352D] outline-none placeholder:text-[#89958A]"
              />
            </div>

            {/* Refresh */}
            <button
              onClick={handleRefresh}
              disabled={loading}
              title="Refresh contacts"
              className="flex h-[34px] w-[54px] shrink-0 items-center justify-center rounded-full border border-[#DCE5DA] bg-[#E8EEE7] text-[#52745E] transition hover:border-[#00A875] hover:bg-[#DCEADF] disabled:opacity-50"

            >
              <RefreshCw
                size={19}
                className={loading ? "animate-spin" : ""}
              />
            </button>

            {/* Add contact */}
            <button
              onClick={openCreateModal}
              title="Add contact"
              aria-label="Add contact"
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#008F68] text-white shadow-sm transition-all hover:bg-[#007A59] hover:shadow-md active:scale-95"

            >
              <Plus size={20} strokeWidth={2} />
            </button>
          </div>

          <div className="flex items-center gap-2 text-sm text-[#718075]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#00A875]" />
            <span className="font-medium">{totalElements} Contacts</span>
          </div>
        </div>

        {/* Contacts table scroll container */}
        <div
          className="min-h-0 flex-1 overflow-auto hide-scrollbar overscroll-contain pr-1"
          onWheel={(e) => {
            if (
              e.shiftKey &&
              Math.abs(e.deltaY) > Math.abs(e.deltaX)
            ) {
              e.currentTarget.scrollLeft += e.deltaY;
            }
          }}
        >
          <div className="min-w-[2330px]">

            {/* Table header */}
            <div
              className={`sticky top-0 z-20 grid ${GRID_COLUMNS} items-center bg-[#F3F5F0] px-5 pb-3 pt-1 text-xs font-medium uppercase tracking-wider text-[#89958A]`}
            >
              <div className="sticky left-0 z-30 bg-[#F3F5F0]">
                Contact
              </div>
              <div>Company</div>
              <div>Designation</div>
              <div>Phone</div>
              <div>Email</div>
              <div>Instagram</div>
              <div>LinkedIn</div>
              <div>Twitter / X</div>
              <div>Address</div>
              <div>Type</div>
              <div>Notes</div>
              <div>Created At</div>
            </div>

            {/* Loading */}
            {loading && (
              <div className="flex min-h-48 items-center justify-center">
                <div className="flex items-center gap-3 text-sm text-[#718075]">
                  <RefreshCw size={18} className="animate-spin text-[#00A875]" />
                  Loading contacts...
                </div>
              </div>
            )}

            {/* Error */}
            {!loading && error && (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center">
                <p className="text-sm text-red-700">{error}</p>

                <button
                  onClick={fetchContacts}
                  className="mt-4 rounded-lg bg-[#17251F] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#263D32]"
                >
                  Try again
                </button>
              </div>
            )}

            {/* Contacts */}
            {!loading && !error && (
              <div className="space-y-1 py-1">
                {filteredContacts.length > 0 ? (
                  filteredContacts.map((contact, index) => (
                    <div
                      key={contact.id}
                      className={`group grid ${GRID_COLUMNS} items-center rounded-2xl px-5 ${
                        index % 2 === 0
                          ? "bg-[#E8EEE7]"
                          : "bg-[#F3F5F0]"
                      }`}
                    >
                      {/* Contact - sticky column with edit button */}
                      <div
                        className={`sticky left-0 z-10 -ml-5 flex h-full min-h-[54px] min-w-0 items-center gap-2 pl-5 pr-2 ${
                          index % 2 === 0
                            ? "bg-[#E8EEE7]"
                            : "bg-[#F3F5F0]"
                        }`}
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#D3E1D3] bg-[#DCE8DA] text-xs font-semibold text-[#397052]">
                          {getInitial(contact.firstName, contact.lastName)}
                        </div>

                        <span
                          className="min-w-0 flex-1 truncate text-sm font-medium text-[#26352D]"
                          title={formatName(contact)}
                        >
                          {formatName(contact)}
                        </span>

                        <button
                          onClick={() => handleEditContact(contact)}
                          title="Edit contact"
                          aria-label={`Edit ${formatName(contact)}`}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#698170] opacity-0 transition hover:bg-[#DDE9DD] hover:text-[#008F68] group-hover:opacity-100 focus:opacity-100"
                        >
                          <Pencil size={14} />
                        </button>
                      </div>

                      {/* Company */}
                      <div
                        className="truncate pr-4 text-sm text-[#5D7465]"
                        title={contact.companyName}
                      >
                        {contact.companyName || "—"}
                      </div>

                      {/* Designation */}
                      <div
                        className="truncate pr-4 text-sm text-[#5D7465]"
                        title={contact.designation}
                      >
                        {contact.designation || "—"}
                      </div>

                      {/* Phone */}
                      <div
                        className="truncate pr-4 text-sm text-[#5D7465]"
                        title={contact.phoneNumber}
                      >
                        {contact.phoneNumber || "—"}
                      </div>

                      {/* Email */}
                      <div
                        className="truncate pr-4 text-sm text-[#5D7465]"
                        title={contact.emailId}
                      >
                        {contact.emailId || "—"}
                      </div>

                      {/* Instagram */}
                      <div
                        className="truncate pr-4 text-sm text-[#5D7465]"
                        title={contact.instagramId}
                      >
                        {contact.instagramId || "—"}
                      </div>

                      {/* LinkedIn */}
                      <div
                        className="truncate pr-4 text-sm text-[#5D7465]"
                        title={contact.linkedinId}
                      >
                        {contact.linkedinId || "—"}
                      </div>

                      {/* Twitter / X */}
                      <div
                        className="truncate pr-4 text-sm text-[#5D7465]"
                        title={contact.twitterId}
                      >
                        {contact.twitterId || "—"}
                      </div>

                      {/* Address */}
                      <div
                        className="truncate pr-4 text-sm text-[#5D7465]"
                        title={contact.address}
                      >
                        {contact.address || "—"}
                      </div>

                      {/* Type */}
                      <div>
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold tracking-wide ${getTypeStyle(contact.type)}`}
                        >
                          {formatType(contact.type)}
                        </span>
                      </div>

                      {/* Notes */}
                      <div
                        className="truncate pr-4 text-sm text-[#5D7465]"
                        title={contact.notes}
                      >
                        {contact.notes || "—"}
                      </div>

                      {/* Created At */}
                      <div
                        className="truncate pr-4 text-sm text-[#829084]"
                        title={contact.createdAt}
                      >
                        {formatDate(contact.createdAt)}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl py-16 text-center">
                    <Users size={26} className="mx-auto text-[#A1AEA2]" />

                    <p className="mt-3 text-sm font-medium text-[#526458]">
                      {search ? "No contacts found" : "No contacts yet"}
                    </p>

                    <p className="mt-1 text-xs text-[#929D93]">
                      {search
                        ? "Try searching with another name, company, email or phone."
                        : "Add your first contact to get started."}
                    </p>

                    {!search && (
                      <button
                        onClick={openCreateModal}
                        className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#17251F] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#263D32]"
                      >
                        <UserPlus size={16} strokeWidth={2} />
                        Add Contact
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Pagination - outside table scroll */}
        {!loading && !error && (
          <div className="mt-4 flex shrink-0 flex-wrap items-center justify-between gap-4 border-t border-[#D8E1D6] py-4">
            <p className="text-sm text-[#829084]">
              Showing{" "}
              <span className="font-semibold text-[#405749]">
                {filteredContacts.length}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-[#405749]">
                {totalElements}
              </span>{" "}
              contacts
            </p>

            <div className="flex items-center gap-3">
              <button
                onClick={() => handlePageChange(page - 1)}
                disabled={page <= 0 || loading}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#DCE5DA] bg-white text-[#52705C] transition hover:border-[#00A875] hover:bg-[#EDF5ED] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
              </button>

              <span className="min-w-12 text-center text-sm font-medium text-[#526458]">
                {totalPages === 0 ? 0 : page + 1} / {totalPages}
              </span>

              <button
                onClick={() => handlePageChange(page + 1)}
                disabled={page + 1 >= totalPages || loading}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#DCE5DA] bg-white text-[#52705C] transition hover:border-[#00A875] hover:bg-[#EDF5ED] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create/Edit Contact Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#101D17]/55 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="sidebar-scroll max-h-[90vh] w-full max-w-[700px] overflow-y-auto rounded-2xl border border-[#DCE5DA] bg-[#F8FAF6] shadow-2xl">
            {/* Modal Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E1E8DF] bg-[#F8FAF6] px-6 py-5">
              <div>
                <div className="flex items-center gap-2">
                  {editingContact ? (
                    <Pencil
                      size={20}
                      strokeWidth={2}
                      className="text-[#008F68]"
                    />
                  ) : (
                    <UserPlus
                      size={20}
                      strokeWidth={2}
                      className="text-[#008F68]"
                    />
                  )}

                  <h2 className="text-base font-semibold text-[#26352D]">
                    {editingContact ? "Edit Contact" : "Add Contact"}
                  </h2>
                </div>

                <p className="mt-1 text-xs text-[#829084]">
                  {editingContact
                    ? "Update contact information."
                    : "Add a new contact to your company directory."}
                </p>
              </div>

              <button
                onClick={closeModal}
                disabled={submitting}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#829084] transition hover:bg-[#E8EEE7] hover:text-[#26352D]"
              >
                <X size={19} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleCreateContact} className="space-y-5 p-6">
              {/* Name */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {renderField({
                  label: "First name",
                  name: "firstName",
                  icon: User,
                  placeholder: "First name",
                  required: true,
                })}

                {renderField({
                  label: "Last name",
                  name: "lastName",
                  icon: User,
                  placeholder: "Last name",
                })}
              </div>

              {/* Company and designation */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {renderField({
                  label: "Company",
                  name: "companyName",
                  icon: Building2,
                  placeholder: "Company name",
                })}

                {renderField({
                  label: "Designation",
                  name: "designation",
                  icon: User,
                  placeholder: "Job title",
                })}
              </div>

              {/* Email and phone */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {renderField({
                  label: "Email address",
                  name: "emailId",
                  icon: Mail,
                  type: "email",
                  placeholder: "contact@company.com",
                  required: true,
                })}

                {renderField({
                  label: "Phone number",
                  name: "phoneNumber",
                  icon: Phone,
                  placeholder: "+91",
                })}
              </div>

              {/* Contact Type */}
              <div>
                <label className="mb-2 block text-sm font-medium text-[#405749]">
                  Contact type
                </label>

                <select
                  name="type"
                  value={form.type}
                  onChange={handleFormChange}
                  disabled={submitting}
                  className="h-11 w-full rounded-xl border border-[#DCE5DA] bg-white px-4 text-sm text-[#26352D] outline-none transition focus:border-[#00A875]"
                >
                  {CONTACT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {formatType(type)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Social fields */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {renderField({
                  label: "Instagram",
                  name: "instagramId",
                  placeholder: "Instagram username",
                })}

                {renderField({
                  label: "LinkedIn",
                  name: "linkedinId",
                  placeholder: "LinkedIn profile",
                })}

                {renderField({
                  label: "Twitter / X",
                  name: "twitterId",
                  placeholder: "Username",
                })}
              </div>

              {/* Address */}
              {renderField({
                label: "Address",
                name: "address",
                icon: MapPin,
                placeholder: "Contact address",
              })}

              {/* Notes */}
              <div>
                <label className="mb-2 block text-sm font-medium text-[#405749]">
                  Notes
                </label>

                <div className="flex items-start gap-3 rounded-xl border border-[#DCE5DA] bg-white px-4 py-3 transition focus-within:border-[#00A875] focus-within:ring-2 focus-within:ring-[#00A875]/10">
                  <FileText
                    size={17}
                    className="mt-1 shrink-0 text-[#91A092]"
                  />

                  <textarea
                    name="notes"
                    value={form.notes}
                    onChange={handleFormChange}
                    placeholder="Add notes about this contact..."
                    rows={3}
                    disabled={submitting}
                    className="w-full resize-y bg-transparent text-sm text-[#26352D] outline-none placeholder:text-[#A1ACA1]"
                  />
                </div>
              </div>

              {/* Error */}
              {formError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {String(formError)}
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end gap-3 border-t border-[#E1E8DF] pt-5">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                  className="rounded-xl border border-[#DCE5DA] bg-white px-5 py-3 text-sm font-medium text-[#607266] transition hover:bg-[#EDF2EA] disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#17251F] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#263D32] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <LoaderCircle size={16} className="animate-spin" />
                      {editingContact ? "Updating..." : "Creating..."}
                    </>
                  ) : (
                    <>
                      {editingContact ? <Pencil size={16} /> : <Plus size={16} />}
                      {editingContact ? "Save Changes" : "Create Contact"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContactsPage;