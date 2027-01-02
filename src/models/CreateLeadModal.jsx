import React, { useState } from "react";
import {
  X,
  UserPlus,
  User,
  Phone,
  Mail,
  MapPin,
  Globe,
  Lock,
  Star,
  Plus,
  Trash2,
  FileText,
  LoaderCircle,
  Check,
  CircleAlert,
} from "lucide-react";

import InstagramIcon from "@mui/icons-material/Instagram";
import LinkedInIcon from "@mui/icons-material/LinkedIn";
import TwitterIcon from "@mui/icons-material/Twitter";

import axiosInstance from "../api/axiosInstance";

const initialForm = {
  name: "",
  phoneNumber: "",
  instagramId: "",
  emailId: "",
  linkedinId: "",
  twitterId: "",
  address: "",
  notes: "",
  visibility: "PUBLIC",
  rating: 0,
};

const CreateLeadModal = ({ open, onClose, onCreated }) => {
  const [form, setForm] = useState({ ...initialForm });
  const [customFields, setCustomFields] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  if (!open) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleRating = (rating) => {
    setForm((prev) => ({
      ...prev,
      rating: prev.rating === rating ? 0 : rating,
    }));
  };

  const addCustomField = () => {
    setCustomFields((prev) => [...prev, { key: "", value: "" }]);
  };

  const updateCustomField = (index, property, value) => {
    setCustomFields((prev) =>
      prev.map((field, i) =>
        i === index ? { ...field, [property]: value } : field
      )
    );
  };

  const removeCustomField = (index) => {
    setCustomFields((prev) => prev.filter((_, i) => i !== index));
  };

  const resetForm = () => {
    setForm({ ...initialForm });
    setCustomFields([]);
    setError("");
    setFieldErrors({});
  };

  const handleClose = () => {
    if (loading) return;
    resetForm();
    onClose?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const errors = {};
    const email = form.emailId.trim();

    if (!form.name.trim()) errors.name = "Lead name is required.";

    if (!email) errors.emailId = "Email address is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      errors.emailId = "Enter a valid email address.";

    setFieldErrors(errors);

    const firstInvalid = Object.keys(errors)[0];
    if (firstInvalid) {
      e.target.elements[firstInvalid].focus();
      return;
    }

    const customFieldsObject = {};

    customFields.forEach(({ key, value }) => {
      const trimmedKey = key.trim();
      if (trimmedKey) customFieldsObject[trimmedKey] = value;
    });

    const payload = {
      name: form.name.trim(),
      phoneNumber: form.phoneNumber.trim() || null,
      instagramId: form.instagramId.trim() || null,
      emailId: form.emailId.trim() || null,
      linkedinId: form.linkedinId.trim() || null,
      twitterId: form.twitterId.trim() || null,
      address: form.address.trim() || null,
      notes: form.notes.trim() || null,
      visibility: form.visibility,
      rating: form.rating || null,
      customFields:
        Object.keys(customFieldsObject).length > 0
          ? customFieldsObject
          : null,
    };

    try {
      setLoading(true);

      const response = await axiosInstance.post("/Leads/create", payload);

      onCreated?.(response.data);
      resetForm();
      onClose?.();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Unable to create lead. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-[#d7e2d7] bg-[#e8eee7] px-4 py-3 text-sm text-[#314a3d] outline-none placeholder:text-[#9ba99e] transition focus:border-[#009b79] focus:bg-[#f7faf6] focus:ring-4 focus:ring-[#009b79]/10";

  const iconClass = "shrink-0 text-[#819487]";

  const sectionTitle = (Icon, title) => (
    <div className="mb-4 flex items-center gap-2 text-[#008f70]">
      <Icon size={17} />
      <h3 className="text-sm font-bold text-[#3c594a]">{title}</h3>
    </div>
  );

  const fieldLabel = (label, required = false) => (
    <label className="text-xs font-semibold text-[#6d8073]">
      {label} {required && <span className="text-[#009b79">*</span>}
    </label>
  );

  const errorClass = (field) =>
    fieldErrors[field]
      ? "!border-[#d9695a] focus:!ring-[#d9695a]/15"
      : "";

  const fieldError = (field) =>
    fieldErrors[field] && (
      <p
        role="alert"
        className="flex items-center gap-1.5 text-xs font-medium text-[#a64d40]"
      >
        <CircleAlert size={14} />
        {fieldErrors[field]}
      </p>
    );

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#0c1e17]/40 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-[760px] flex-col overflow-hidden rounded-[22px] border border-[#d7e3d7] bg-[#f2f5ef] text-[#30483d] shadow-[0_24px_80px_rgba(22,50,36,0.22)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#d7e2d7] bg-[#e8eee7] px-5 py-5 sm:px-7">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[#008f70] text-white">
              <UserPlus size={21} />
            </div>

            <div>
              <h2 className="text-xl font-bold tracking-tight text-[#233d32]">
                Create new lead
              </h2>
              <p className="mt-1 text-xs text-[#7a8c80]">
                Add a new contact to your lead list
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            aria-label="Close modal"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#d3e0d4] bg-[#f2f5ef] text-[#73877a] transition hover:bg-[#dfe9df] hover:text-[#294b3a] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-7 overflow-y-auto px-5 py-6 sm:px-7">
            {error && (
              <div className="rounded-xl border border-[#e6c9c2] bg-[#f4e7e4] px-4 py-3 text-sm text-[#a64d40]">
                {error}
              </div>
            )}

            {/* Basic information */}
            <section>
              {sectionTitle(User, "Basic information")}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  {fieldLabel("Full name", true)}
                  <div className="relative">
                    <User
                      size={17}
                      className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${iconClass}`}
                    />
                    <input
                      className={`${inputClass} pl-11 ${errorClass("name")}`}
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      placeholder="Enter full name"
                      required
                    />
                  </div>
                  {fieldError("name")}
                </div>

                <div className="space-y-2">
                  {fieldLabel("Phone number")}
                  <div className="relative">
                    <Phone
                      size={17}
                      className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${iconClass}`}
                    />
                    <input
                      className={`${inputClass} pl-11`}
                      type="tel"
                      name="phoneNumber"
                      value={form.phoneNumber}
                      onChange={handleChange}
                      placeholder="Enter phone number"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  {fieldLabel("Email address", true)}
                  <div className="relative">
                    <Mail
                      size={17}
                      className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${iconClass}`}
                    />
                    <input
                      className={`${inputClass} pl-11 ${errorClass("emailId")}`}
                      type="email"
                      name="emailId"
                      value={form.emailId}
                      onChange={handleChange}
                      placeholder="name@example.com"
                      required
                    />
                  </div>
                  {fieldError("emailId")}
                </div>

                <div className="space-y-2">
                  {fieldLabel("Address")}
                  <div className="relative">
                    <MapPin
                      size={17}
                      className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${iconClass}`}
                    />
                    <input
                      className={`${inputClass} pl-11`}
                      name="address"
                      value={form.address}
                      onChange={handleChange}
                      placeholder="Enter address"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Social profiles */}
            <section>
              {sectionTitle(Globe, "Social profiles")}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  {fieldLabel("Instagram")}
                  <div className="relative">
                    <InstagramIcon
                      fontSize="small"
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#819487]"
                    />
                    <input
                      className={`${inputClass} pl-11`}
                      name="instagramId"
                      value={form.instagramId}
                      onChange={handleChange}
                      placeholder="Instagram username"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  {fieldLabel("LinkedIn")}
                  <div className="relative">
                    <LinkedInIcon
                      fontSize="small"
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#819487]"
                    />
                    <input
                      className={`${inputClass} pl-11`}
                      name="linkedinId"
                      value={form.linkedinId}
                      onChange={handleChange}
                      placeholder="LinkedIn profile"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  {fieldLabel("Twitter / X")}
                  <div className="relative">
                    <TwitterIcon
                      fontSize="small"
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#819487]"
                    />
                    <input
                      className={`${inputClass} pl-11`}
                      name="twitterId"
                      value={form.twitterId}
                      onChange={handleChange}
                      placeholder="Twitter username"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Lead settings */}
            <section>
              {sectionTitle(Lock, "Lead settings")}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  {fieldLabel("Visibility")}

                  <div className="flex min-h-[46px] gap-1 rounded-xl border border-[#d6e2d6] bg-[#e5ece5] p-1">
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, visibility: "PUBLIC" }))
                      }
                      className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-2 text-xs transition ${
                        form.visibility === "PUBLIC"
                          ? "bg-[#f8faf8] font-semibold text-[#008f70] shadow-sm"
                          : "text-[#718578] hover:bg-[#dce7dd]"
                      }`}
                    >
                      <Globe size={16} />
                      Public
                      {form.visibility === "PUBLIC" && <Check size={14} />}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, visibility: "PRIVATE" }))
                      }
                      className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-2 text-xs transition ${
                        form.visibility === "PRIVATE"
                          ? "bg-[#f8faf8] font-semibold text-[#008f70] shadow-sm"
                          : "text-[#718578] hover:bg-[#dce7dd]"
                      }`}
                    >
                      <Lock size={16} />
                      Private
                      {form.visibility === "PRIVATE" && <Check size={14} />}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {fieldLabel("Lead rating")}

                  <div className="flex min-h-[46px] items-center justify-between gap-2 rounded-xl border border-[#d7e2d7] bg-[#e8eee7] px-3">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          type="button"
                          key={star}
                          onClick={() => handleRating(star)}
                          aria-label={`Rate ${star} stars`}
                          className={`rounded p-0.5 transition hover:scale-110 ${
                            form.rating >= star
                              ? "text-[#d4a443]"
                              : "text-[#bdc9be]"
                          }`}
                        >
                          <Star
                            size={20}
                            fill={form.rating >= star ? "currentColor" : "none"}
                          />
                        </button>
                      ))}
                    </div>

                    <span className="whitespace-nowrap text-[11px] text-[#8a9a8e]">
                      {form.rating ? `${form.rating}/5` : "Not rated"}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* Notes */}
            <section>
              {sectionTitle(FileText, "Notes")}

              <textarea
                className={`${inputClass} min-h-[95px] resize-y`}
                name="notes"
                value={form.notes}
                onChange={handleChange}
                placeholder="Add any additional information about this lead..."
                rows={3}
              />
            </section>

            {/* Custom fields */}
            <section>
              <div className="flex items-center justify-between gap-3">
                <div>
                  {sectionTitle(Plus, "Custom fields")}
                  <p className="-mt-2 text-xs text-[#829186]">
                    Add additional information to this lead
                  </p>
                </div>

                <button
                  type="button"
                  onClick={addCustomField}
                  className="flex shrink-0 items-center gap-1.5 rounded-xl border border-[#cdddcf] bg-[#e6eee6] px-3 py-2 text-xs font-semibold text-[#4b7660] transition hover:border-[#a8c7af] hover:bg-[#dce9de]"
                >
                  <Plus size={16} />
                  Add field
                </button>
              </div>

              {customFields.length > 0 ? (
                <div className="mt-4 space-y-2.5">
                  {customFields.map((field, index) => (
                    <div
                      key={index}
                      className="grid grid-cols-[1fr_1fr_42px] gap-2"
                    >
                      <input
                        className={inputClass}
                        placeholder="Field name"
                        value={field.key}
                        onChange={(e) =>
                          updateCustomField(index, "key", e.target.value)
                        }
                      />

                      <input
                        className={inputClass}
                        placeholder="Field value"
                        value={field.value}
                        onChange={(e) =>
                          updateCustomField(index, "value", e.target.value)
                        }
                      />

                      <button
                        type="button"
                        onClick={() => removeCustomField(index)}
                        aria-label="Delete custom field"
                        className="flex items-center justify-center rounded-xl border border-[#e6d4d0] bg-[#f1e7e4] text-[#b47a70] transition hover:bg-[#e8d6d2] hover:text-[#a85446]"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-3 rounded-xl border border-dashed border-[#cbd9cd] p-4 text-center text-xs text-[#94a397]">
                  No custom fields added
                </div>
              )}
            </section>
          </div>

          {/* Footer */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[#d7e2d7] bg-[#e8eee7] px-5 py-4 sm:px-7">
            <span className="flex items-center gap-2 text-[11px] text-[#8a998e]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#009b79]" />
              Required fields
            </span>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleClose}
                disabled={loading}
                className="min-h-[41px] rounded-xl border border-[#d2dfd3] bg-[#f1f5ef] px-4 text-sm font-semibold text-[#718578] transition hover:bg-[#e1eae1] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={loading}
                className="flex min-h-[41px] items-center justify-center gap-2 rounded-xl border border-[#00876c] bg-[#009879] px-4 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#00876c] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <LoaderCircle size={17} className="animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <UserPlus size={17} />
                    Create lead
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateLeadModal;