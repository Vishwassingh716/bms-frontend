import { useCallback, useEffect, useMemo, useState } from "react";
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
  BriefcaseBusiness,
  CalendarDays,
  LoaderCircle,
  UserPlus,
  UserPlus2,
  ShieldCheck,
  UserRound,
  Trash2,
} from "lucide-react";
import axiosInstance from "../api/axiosInstance";

const PAGE_SIZE = 25;

const UsersPage = () => {
  const [employees, setEmployees] = useState([]);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [modalOpen, setModalOpen] = useState(false);

  // Lead Access Modal States
  const [accessModalOpen, setAccessModalOpen] = useState(false);
  const [accessOwner, setAccessOwner] = useState(null);

  const [accessGrants, setAccessGrants] = useState([]);
  const [loadingAccessGrants, setLoadingAccessGrants] = useState(false);

  const [accessRecipientId, setAccessRecipientId] = useState("");
  const [accessLevel, setAccessLevel] = useState("VIEW");

  const [grantingAccess, setGrantingAccess] = useState(false);
  const [revokingEmployeeId, setRevokingEmployeeId] = useState(null);

  const [accessError, setAccessError] = useState("");

  const [form, setForm] = useState({
    name: "",
    emailId: "",
    roleId: "2",
  });

  const [formError, setFormError] = useState("");

  // Fetch employees
  const fetchEmployees = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axiosInstance.get("/users/employee");

      setEmployees(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error("Failed to fetch employees:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load employees. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  // Search employees
  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return employees;

    return employees.filter((employee) =>
      [
        employee.name,
        employee.emailId,
        employee.designation,
        employee.status,
      ].some((value) => value?.toLowerCase().includes(query))
    );
  }, [employees, search]);

  // Client-side pagination
  const totalPages = Math.ceil(filteredEmployees.length / PAGE_SIZE);

  const paginatedEmployees = useMemo(() => {
    const start = page * PAGE_SIZE;

    return filteredEmployees.slice(start, start + PAGE_SIZE);
  }, [filteredEmployees, page]);

  // Reset page when search changes
  useEffect(() => {
    setPage(0);
  }, [search]);

  const getInitial = (name) =>
    name?.trim()?.charAt(0)?.toUpperCase() || "E";

  const formatDesignation = (designation) => {
    if (!designation) return "Not assigned";

    return designation
      .replace("ROLE_", "")
      .toLowerCase()
      .replace(/_/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Employee status styling
  const getStatusStyle = (status) => {
    switch (status?.toUpperCase()) {
      case "ACTIVE":
        return "bg-[#E0F3E7] text-[#27804B] border-[#B8DDC5]";

      case "INVITED":
        return "bg-[#FFF4DB] text-[#A66B12] border-[#F0D69B]";

      case "INACTIVE":
        return "bg-[#FCE8E8] text-[#B54747] border-[#F2C5C5]";

      default:
        return "bg-[#ECEFED] text-[#718075] border-[#DCE5DA]";
    }
  };

  const formatStatus = (status) => {
    if (!status) return "Unknown";

    return (
      status.charAt(0).toUpperCase() +
      status.slice(1).toLowerCase()
    );
  };

  // Form handling
  const handleFormChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setFormError("");
  };

  const closeModal = () => {
    if (submitting) return;

    setModalOpen(false);
    setFormError("");

    setForm({
      name: "",
      emailId: "",
      roleId: "2",
    });
  };

  // Onboard employee
  const handleOnboard = async (e) => {
    e.preventDefault();

    setFormError("");
    setSuccess("");

    if (!form.name.trim()) {
      setFormError("Please enter the employee name.");
      return;
    }

    if (!form.emailId.trim()) {
      setFormError("Please enter the employee email.");
      return;
    }

    try {
      setSubmitting(true);

      const payload = {
        name: form.name.trim(),
        emailId: form.emailId.trim(),
        roleId: Number(form.roleId),
      };

      await axiosInstance.post("/auth/onboarduser", payload);

      closeModal();

      setSuccess("Employee onboarding invitation sent successfully.");

      await fetchEmployees();
    } catch (err) {
      console.error("Employee onboarding failed:", err);

      setFormError(
        err.response?.data?.message ||
          err.response?.data ||
          "Unable to onboard employee. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Fetch existing lead access grants for an owner
  const openAccessModal = async (employee) => {
    setAccessOwner(employee);
    setAccessRecipientId("");
    setAccessLevel("VIEW");
    setAccessError("");
    setAccessGrants([]);
    setAccessModalOpen(true);

    try {
      setLoadingAccessGrants(true);

      const response = await axiosInstance.get(
        `/Leads/access-grants/${employee.id}`
      );

      setAccessGrants(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error("Failed to fetch lead access grants:", err);

      setAccessError(
        err.response?.data?.message ||
          "Failed to load access permissions."
      );
    } finally {
      setLoadingAccessGrants(false);
    }
  };

  // Close Lead Access Modal
  const closeAccessModal = () => {
    if (grantingAccess || revokingEmployeeId !== null) return;

    setAccessModalOpen(false);
    setAccessOwner(null);
    setAccessRecipientId("");
    setAccessLevel("VIEW");
    setAccessGrants([]);
    setAccessError("");
    setLoadingAccessGrants(false);
  };

  // Grant Lead Access
  const handleGrantLeadAccess = async () => {
    if (!accessOwner?.id || !accessRecipientId || !accessLevel) {
      setAccessError("Please select an employee and access level.");
      return;
    }

    try {
      setGrantingAccess(true);
      setAccessError("");
      setSuccess("");

      await axiosInstance.post("/Leads/grant-access", {
        ownerId: accessOwner.id,
        givenToEmployeeId: accessRecipientId,
        accessLevel,
      });

      setSuccess("Lead access granted successfully.");
      setAccessRecipientId("");

      // Refresh grants
      const response = await axiosInstance.get(
        `/Leads/access-grants/${accessOwner.id}`
      );

      setAccessGrants(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error("Failed to grant lead access:", err);

      setAccessError(
        err.response?.data?.message ||
          "Failed to grant lead access. Please try again."
      );
    } finally {
      setGrantingAccess(false);
    }
  };

  // Revoke Lead Access
  const handleRevokeLeadAccess = async (employeeId) => {
    if (!accessOwner?.id || !employeeId) return;

    try {
      setRevokingEmployeeId(employeeId);
      setAccessError("");
      setSuccess("");

      await axiosInstance.delete(
        `/Leads/access-revoke/${accessOwner.id}/${employeeId}`
      );

      setSuccess("Lead access revoked successfully.");

      // Optimistically remove from UI
      setAccessGrants((prev) =>
        prev.filter((grant) => grant.givenToEmployeeId !== employeeId)
      );
    } catch (err) {
      console.error("Failed to revoke lead access:", err);

      setAccessError(
        err.response?.data?.message ||
          "Failed to revoke lead access. Please try again."
      );
    } finally {
      setRevokingEmployeeId(null);
    }
  };

  const handleRefresh = () => {
    setSearch("");
    setPage(0);
    setSuccess("");
    fetchEmployees();
  };

  const handlePageChange = (newPage) => {
    if (newPage < 0 || newPage >= totalPages || loading) {
      return;
    }

    setPage(newPage);
  };

  return (
    <div className="min-h-[calc(100vh-56px)] bg-[#F3F5F0] px-6 py-8 text-[#26352D] sm:px-8 lg:px-10">
      <div className="mx-auto max-w-[1600px]">
        {/* Success message */}
        {success && (
          <div className="mb-5 flex items-center justify-between rounded-xl border border-[#B8DDC5] bg-[#E8F5EB] px-4 py-3 text-sm text-[#397052]">
            <span>{success}</span>

            <button onClick={() => setSuccess("")}>
              <X size={17} />
            </button>
          </div>
        )}

        {/* Search and count */}
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex w-full max-w-[600px] items-center gap-3">
            <div className="flex h-[34px] flex-1 items-center gap-3 rounded-full border border-[#DCE5DA] bg-[#E8EEE7] px-5 transition focus-within:border-[#00A875] focus-within:ring-2 focus-within:ring-[#00A875]/10">
              <Search size={20} className="shrink-0 text-[#829184]" />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search employees"
                className="w-full bg-transparent text-sm text-[#26352D] outline-none placeholder:text-[#89958A]"
              />
            </div>

            <button
              onClick={handleRefresh}
              disabled={loading}
              title="Refresh employees"
              className="flex h-[34px] w-[54px] shrink-0 items-center justify-center rounded-full border border-[#DCE5DA] bg-[#E8EEE7] text-[#52745E] transition hover:border-[#00A875] hover:bg-[#DCEADF] disabled:opacity-50"
            >
              <RefreshCw
                size={19}
                className={loading ? "animate-spin" : ""}
              />
            </button>

            <button
              onClick={() => setModalOpen(true)}
              title="Add employee"
              aria-label="Add employee"
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#008F68] text-white shadow-sm transition-all hover:bg-[#007A59] hover:shadow-md active:scale-95"
            >
              <UserPlus size={20} strokeWidth={2} />
            </button>
          </div>

          <div className="flex items-center gap-2 text-sm text-[#718075]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#00A875]" />
            <span className="font-medium">{employees.length} Employees</span>
          </div>
        </div>

        {/* Table header */}
        <div className="grid grid-cols-12 px-6 pb-4 text-xs font-medium uppercase tracking-wider text-[#89958A]">
          <div className="col-span-5">Employee</div>
          <div className="col-span-3">Email</div>
          <div className="hidden sm:col-span-2 sm:block">Designation</div>
          <div className="col-span-2 sm:col-span-1">Status</div>
          <div className="hidden text-right sm:col-span-1 sm:block">Joined</div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex min-h-48 items-center justify-center">
            <div className="flex items-center gap-3 text-sm text-[#718075]">
              <RefreshCw size={18} className="animate-spin text-[#00A875]" />
              Loading employees...
            </div>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center">
            <p className="text-sm text-red-700">{error}</p>

            <button
              onClick={fetchEmployees}
              className="mt-4 rounded-lg bg-[#17251F] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#263D32]"
            >
              Try again
            </button>
          </div>
        )}

        {/* Employees */}
        {!loading && !error && (
          <div className="space-y-2">
            {paginatedEmployees.length > 0 ? (
              paginatedEmployees.map((employee, index) => (
                <div
                  key={employee.id || employee.emailId}
                  className={`grid grid-cols-12 items-center rounded-2xl px-4 py-2 transition duration-200 sm:px-6 ${
                    index % 2 === 0
                      ? "bg-[#E8EEE7]"
                      : "bg-transparent hover:bg-[#E8EEE7]/70"
                  } hover:shadow-[0_3px_14px_rgba(23,37,31,0.05)]`}
                >
                  {/* Employee */}
                  <div className="col-span-5 flex min-w-0 items-center gap-4">
                    <div className="flex h-8 w-11 shrink-0 items-center justify-center rounded-full border border-[#D3E1D3] bg-[#DCE8DA] text-sm font-semibold text-[#397052]">
                      {getInitial(employee.name)}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#26352D]">
                        {employee.name}
                      </p>

                      {/* Manage Access */}
                      <button
                        type="button"
                        onClick={() => openAccessModal(employee)}
                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#397052] transition hover:text-[#008F68]"
                      >
                        <ShieldCheck size={13} />
                        Manage Access
                      </button>
                    </div>
                  </div>

                  {/* Email */}
                  <div className="col-span-3 min-w-0 text-sm text-[#5D7465]">
                    <span className="block truncate">{employee.emailId}</span>
                  </div>

                  {/* Designation */}
                  <div className="hidden text-sm text-[#5D7465] sm:col-span-2 sm:block">
                    <span className="line-clamp-2">
                      {formatDesignation(employee.designation)}
                    </span>
                  </div>

                  {/* Status */}
                  <div className="col-span-2 sm:col-span-1">
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-1 text-[10px] font-semibold tracking-wide ${getStatusStyle(
                        employee.status
                      )}`}
                    >
                      {formatStatus(employee.status)}
                    </span>
                  </div>

                  {/* Joining date */}
                  <div className="hidden text-right text-sm text-[#78867B] sm:col-span-1 sm:block">
                    {formatDate(employee.joiningDate)}
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-[#D6E0D5] py-16 text-center">
                <Users size={26} className="mx-auto text-[#A1AEA2]" />

                <p className="mt-3 text-sm font-medium text-[#526458]">
                  {search ? "No employees found" : "No employees yet"}
                </p>

                <p className="mt-1 text-xs text-[#929D93]">
                  {search
                    ? "Try searching with another name or email."
                    : "Add your first employee to get started."}
                </p>

                {!search && (
                  <button
                    onClick={() => setModalOpen(true)}
                    className="mt-5 inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white transition hover:bg-black/45 bg-[#17251F]"
                  >
                    <UserPlus size={16} strokeWidth={2} />
                    Add Employee
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Pagination */}
        {!loading && !error && (
          <div className="mt-9 flex flex-wrap items-center justify-between gap-4 border-t border-[#D8E1D6] pt-6">
            <p className="text-sm text-[#829084]">
              <span className="font-semibold text-[#405749]">
                {paginatedEmployees.length}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-[#405749]">
                {filteredEmployees.length}
              </span>{" "}
              employees
            </p>

            <div className="flex items-center gap-3">
              <button
                onClick={() => handlePageChange(page - 1)}
                disabled={page <= 0 || loading}
                className="inline-flex items-center gap-2 rounded-xl border border-[#DCE5DA] bg-white px-4 py-3 text-sm text-[#52705C] transition hover:border-[#00A875] hover:bg-[#EDF5ED] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
              </button>

              <span className="min-w-12 text-center text-sm font-medium text-[#526458]">
                {totalPages === 0 ? 0 : page + 1} / {totalPages}
              </span>

              <button
                onClick={() => handlePageChange(page + 1)}
                disabled={page + 1 >= totalPages || loading}
                className="inline-flex items-center gap-2 rounded-xl border border-[#DCE5DA] bg-white px-4 py-3 text-sm text-[#52705C] transition hover:border-[#00A875] hover:bg-[#EDF5ED] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Manage Lead Access Modal */}
      {accessModalOpen && accessOwner && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-[#101D17]/55 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeAccessModal();
          }}
        >
          <div className="w-full max-w-[560px] overflow-hidden rounded-2xl border border-[#DCE5DA] bg-[#F8FAF6] shadow-2xl">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-[#E1E8DF] px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E0EEE1] text-[#27804B]">
                  <ShieldCheck size={20} />
                </div>

                <div>
                  <h2 className="text-base font-semibold text-[#26352D]">
                    Lead Access Management
                  </h2>

                  <p className="mt-1 text-xs text-[#829084]">
                    Manage who can access this employee's leads
                  </p>
                </div>
              </div>

              <button
                onClick={closeAccessModal}
                disabled={grantingAccess || revokingEmployeeId !== null}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#829084] transition hover:bg-[#E8EEE7] hover:text-[#26352D] disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            <div className="max-h-[75vh] overflow-y-auto">
              {/* Lead Owner */}
              <div className="border-b border-[#E1E8DF] px-6 py-5">
                <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[#829084]">
                  Lead owner
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#D3E1D3] bg-[#DCE8DA] text-sm font-semibold text-[#397052]">
                    {getInitial(accessOwner.name)}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#26352D]">
                      {accessOwner.name}
                    </p>

                    <p className="truncate text-xs text-[#829084]">
                      {accessOwner.emailId}
                    </p>
                  </div>
                </div>
              </div>

              {/* Existing Access */}
              <div className="px-6 py-5">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-[#26352D]">
                      Employees with access
                    </h3>

                    <p className="mt-1 text-xs text-[#829084]">
                      People who can access {accessOwner.name}'s leads
                    </p>
                  </div>

                  <span className="rounded-full border border-[#DCE5DA] bg-[#E8EEE7] px-3 py-1 text-xs font-semibold text-[#526458]">
                    {accessGrants.length}
                  </span>
                </div>

                {/* Loading */}
                {loadingAccessGrants ? (
                  <div className="flex min-h-[130px] items-center justify-center">
                    <div className="flex items-center gap-2 text-sm text-[#829084]">
                      <LoaderCircle
                        size={17}
                        className="animate-spin text-[#00A875]"
                      />
                      Loading permissions...
                    </div>
                  </div>
                ) : accessGrants.length > 0 ? (
                  <div className="space-y-2">
                    {accessGrants.map((grant) => (
                      <div
                        key={grant.givenToEmployeeId}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#DCE5DA] bg-white p-3 transition hover:border-[#C4D7C6]"
                      >
                        {/* Employee */}
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8EEE7] text-xs font-semibold text-[#397052]">
                            {getInitial(grant.employeeName)}
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#26352D]">
                              {grant.employeeName}
                            </p>

                            <p className="truncate text-xs text-[#829084]">
                              {grant.emailId}
                            </p>

                            <div className="mt-1.5">
                              <span
                                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                  grant.accessLevel === "EDIT"
                                    ? "border-[#D3E4D5] bg-[#E0F3E7] text-[#27804B]"
                                    : "border-[#DCE5DA] bg-[#F1F4EF] text-[#68796C]"
                                }`}
                              >
                                {grant.accessLevel === "EDIT"
                                  ? "EDIT · Can modify"
                                  : "VIEW · Read only"}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Revoke */}
                        <button
                          type="button"
                          onClick={() =>
                            handleRevokeLeadAccess(grant.givenToEmployeeId)
                          }
                          disabled={
                            grantingAccess || revokingEmployeeId !== null
                          }
                          title="Revoke access"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#F0D4D4] bg-[#FDF3F3] text-[#B54747] transition hover:border-[#E7BDBD] hover:bg-[#FCE8E8] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {revokingEmployeeId === grant.givenToEmployeeId ? (
                            <LoaderCircle size={15} className="animate-spin" />
                          ) : (
                            <Trash2 size={15} />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-[#D5DFD4] bg-[#F2F5F0] px-5 py-8 text-center">
                    <Users size={23} className="mx-auto text-[#A1AEA2]" />

                    <p className="mt-3 text-sm font-medium text-[#526458]">
                      No access granted
                    </p>

                    <p className="mt-1 text-xs text-[#929D93]">
                      No other employees currently have access to these leads.
                    </p>
                  </div>
                )}
              </div>

              {/* Grant Access Section */}
              <div className="border-t border-[#E1E8DF] bg-[#F1F5EF] px-6 py-5">
                <div className="mb-4">
                  <h3 className="text-sm font-semibold text-[#26352D]">
                    Grant new access
                  </h3>

                  <p className="mt-1 text-xs text-[#829084]">
                    Give another employee access to this employee's leads.
                  </p>
                </div>

                <div className="space-y-4">
                  {/* Employee selection */}
                  <div>
                    <label className="mb-2 block text-xs font-medium text-[#405749]">
                      Employee
                    </label>

                    <div className="flex h-11 items-center gap-3 rounded-xl border border-[#DCE5DA] bg-white px-3 transition focus-within:border-[#00A875]">
                      <UserRound
                        size={16}
                        className="shrink-0 text-[#91A092]"
                      />

                      <select
                        value={accessRecipientId}
                        onChange={(e) => {
                          setAccessRecipientId(e.target.value);
                          setAccessError("");
                        }}
                        disabled={
                          grantingAccess || revokingEmployeeId !== null
                        }
                        className="w-full bg-transparent text-sm text-[#26352D] outline-none"
                      >
                        <option value="">Select employee</option>

                        {employees
                          .filter(
                            (employee) =>
                              employee.id !== accessOwner.id &&
                              !accessGrants.some(
                                (grant) =>
                                  grant.givenToEmployeeId === employee.id
                              )
                          )
                          .map((employee) => (
                            <option key={employee.id} value={employee.id}>
                              {employee.name} — {employee.emailId}
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>

                  {/* Access Level */}
                  <div>
                    <label className="mb-2 block text-xs font-medium text-[#405749]">
                      Permission
                    </label>

                    <div className="flex h-11 items-center gap-3 rounded-xl border border-[#DCE5DA] bg-white px-3 transition focus-within:border-[#00A875]">
                      <ShieldCheck
                        size={16}
                        className="shrink-0 text-[#91A092]"
                      />

                      <select
                        value={accessLevel}
                        onChange={(e) => setAccessLevel(e.target.value)}
                        disabled={
                          grantingAccess || revokingEmployeeId !== null
                        }
                        className="w-full bg-transparent text-sm text-[#26352D] outline-none"
                      >
                        <option value="VIEW">VIEW — Read only</option>
                        <option value="EDIT">EDIT — View and edit</option>
                      </select>
                    </div>
                  </div>

                  {/* Explanation */}
                  <div className="rounded-xl border border-[#DCE5DA] bg-[#E8EEE7] p-3">
                    <p className="text-xs leading-5 text-[#526458]">
                      {accessLevel === "VIEW"
                        ? "The employee will be able to view the owner's leads, but cannot modify them."
                        : "The employee will be able to view and modify the owner's leads."}
                    </p>
                  </div>

                  {/* Error */}
                  {accessError && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                      {String(accessError)}
                    </div>
                  )}

                  {/* Grant button */}
                  <button
                    type="button"
                    onClick={handleGrantLeadAccess}
                    disabled={
                      !accessRecipientId ||
                      grantingAccess ||
                      revokingEmployeeId !== null
                    }
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#17251F] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#263D32] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {grantingAccess ? (
                      <>
                        <LoaderCircle size={16} className="animate-spin" />
                        Granting access...
                      </>
                    ) : (
                      <>
                        <ShieldCheck size={16} />
                        Grant Access
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Employee Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#101D17]/55 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="w-full max-w-[480px] overflow-hidden rounded-2xl border border-[#DCE5DA] bg-[#F8FAF6] shadow-2xl">
            {/* Modal header */}
            <div className="flex items-center justify-between border-b border-[#E1E8DF] px-6 py-5">
              <div>
                <div className="flex items-center gap-2">
                  <UserPlus2 size={20} strokeWidth={2} />

                  <h2 className="text-base font-semibold text-[#26352D]">
                    Add Employee
                  </h2>
                </div>

                <p className="mt-1 text-xs text-[#829084]">
                  Create an employee account and send an invitation.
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
            <form onSubmit={handleOnboard} className="space-y-5 p-6">
              {/* Name */}
              <div>
                <label className="mb-2 block text-sm font-medium text-[#405749]">
                  Employee name
                </label>

                <div className="flex h-12 items-center gap-3 rounded-xl border border-[#DCE5DA] bg-white px-4 transition focus-within:border-[#00A875] focus-within:ring-2 focus-within:ring-[#00A875]/10">
                  <User size={17} className="text-[#91A092]" />

                  <input
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={handleFormChange}
                    placeholder="Enter full name"
                    required
                    disabled={submitting}
                    className="w-full bg-transparent text-sm text-[#26352D] outline-none placeholder:text-[#A1ACA1]"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="mb-2 block text-sm font-medium text-[#405749]">
                  Email address
                </label>

                <div className="flex h-12 items-center gap-3 rounded-xl border border-[#DCE5DA] bg-white px-4 transition focus-within:border-[#00A875] focus-within:ring-2 focus-within:ring-[#00A875]/10">
                  <Mail size={17} className="text-[#91A092]" />

                  <input
                    type="email"
                    name="emailId"
                    value={form.emailId}
                    onChange={handleFormChange}
                    placeholder="employee@company.com"
                    required
                    disabled={submitting}
                    className="w-full bg-transparent text-sm text-[#26352D] outline-none placeholder:text-[#A1ACA1]"
                  />
                </div>
              </div>

              {/* Role */}
              <div>
                <label className="mb-2 block text-sm font-medium text-[#405749]">
                  Employee role
                </label>

                <div className="flex h-12 items-center gap-3 rounded-xl border border-[#DCE5DA] bg-white px-4 transition focus-within:border-[#00A875]">
                  <BriefcaseBusiness size={17} className="text-[#91A092]" />

                  <select
                    name="roleId"
                    value={form.roleId}
                    onChange={handleFormChange}
                    disabled={submitting}
                    className="w-full bg-transparent text-sm text-[#26352D] outline-none"
                  >
                    <option value="1">Company Admin</option>
                    <option value="2">Sales Executive</option>
                  </select>
                </div>
              </div>

              {/* Form error */}
              {formError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {String(formError)}
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-2">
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
                  className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white transition bg-[#17251F] hover:bg-black/45 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <LoaderCircle size={16} className="animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>Invite</>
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

export default UsersPage;