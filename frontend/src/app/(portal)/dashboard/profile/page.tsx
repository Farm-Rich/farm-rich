"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Check,
  CheckCircle2,
  KeyRound,
  LogOut,
  Mail,
  Pencil,
  Phone,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { SUBSTITUTION_PREFERENCES } from "@/lib/catalogData";
import type { SubstitutionPreference } from "@/lib/validators";
import { normalizeNigerianPhone } from "@/lib/format";
import { useAuthStore } from "@/store/useAuthStore";
import { useCartStore } from "@/store/useCartStore";

export default function DashboardProfilePage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const orders = useAuthStore((s) => s.orders);
  const savedAddresses = useAuthStore((s) => s.savedAddresses);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const signOut = useAuthStore((s) => s.signOut);
  const showToast = useCartStore((s) => s.showToast);

  const savedName = user?.fullName || "";
  const savedPhone = user?.phone || "";
  const activeSub: SubstitutionPreference =
    user?.defaultSubstitutionPreference || "CALL_APPROVE";
  const cutoffReminder = user?.emailPreferences?.cutoffReminder ?? true;
  const dispatchUpdates = user?.emailPreferences?.dispatchUpdates ?? true;

  const [isEditingIdentity, setIsEditingIdentity] = useState(false);
  const [fullName, setFullName] = useState(savedName);
  const [phone, setPhone] = useState(savedPhone);
  const [nameError, setNameError] = useState<string | null>(null);
  const [resetEmailSent, setResetEmailSent] = useState(false);

  const hasIdentityChanges =
    fullName.trim() !== savedName || phone.trim() !== savedPhone;

  function openIdentityEdit() {
    setFullName(savedName);
    setPhone(savedPhone);
    setNameError(null);
    setIsEditingIdentity(true);
  }

  function cancelIdentityEdit() {
    setFullName(savedName);
    setPhone(savedPhone);
    setNameError(null);
    setIsEditingIdentity(false);
  }

  function handleSaveIdentity(e: React.FormEvent) {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      setNameError("Enter your full name (at least 2 characters).");
      document.getElementById("prof-name")?.focus();
      return;
    }
    setNameError(null);
    const cleanPhone = normalizeNigerianPhone(phone);
    setPhone(cleanPhone);
    updateProfile({
      fullName: fullName.trim(),
      phone: cleanPhone,
    });
    setIsEditingIdentity(false);
    showToast("Personal details updated.");
  }

  function handleSelectSubstitution(prefId: SubstitutionPreference) {
    if (prefId === activeSub) return;
    updateProfile({ defaultSubstitutionPreference: prefId });
    showToast("Default substitution rule saved.");
  }

  function handleToggleEmailPref(
    key: "cutoffReminder" | "dispatchUpdates",
    nextValue: boolean
  ) {
    updateProfile({
      emailPreferences: {
        cutoffReminder: key === "cutoffReminder" ? nextValue : cutoffReminder,
        dispatchUpdates:
          key === "dispatchUpdates" ? nextValue : dispatchUpdates,
      },
    });
    showToast(
      key === "cutoffReminder"
        ? nextValue
          ? "Thursday cut-off reminders enabled."
          : "Thursday cut-off reminders paused."
        : nextValue
          ? "Dispatch milestone emails enabled."
          : "Dispatch milestone emails paused."
    );
  }

  function handleRequestPasswordReset() {
    setResetEmailSent(true);
    showToast(
      `Password reset link queued for ${user?.email || "your email"}.`
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Primary Settings Column (lg:col-span-8) */}
      <div className="lg:col-span-8 space-y-6">
        {/* Identity & Contact Card (Read-only until user clicks Edit) */}
        <section className="rounded-2xl bg-white border border-farm-border p-6 sm:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-farm-border">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-farm-forest text-farm-turmeric font-serif font-bold text-lg flex items-center justify-center shrink-0">
                {user?.initials || "FR"}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-serif text-xl font-semibold text-farm-forest truncate">
                    {user?.fullName || "Subscriber"}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-farm-mist text-farm-emerald text-xs font-semibold">
                    Abuja member
                  </span>
                </div>
                <p className="text-xs text-farm-slate truncate mt-0.5">
                  {user?.email}
                </p>
              </div>
            </div>

            {!isEditingIdentity ? (
              <button
                type="button"
                onClick={openIdentityEdit}
                className="self-start sm:self-auto px-4 py-2 rounded-xl bg-farm-cream border border-farm-border hover:border-farm-forest text-xs font-bold text-farm-forest inline-flex items-center gap-1.5 transition-colors shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Profile</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={cancelIdentityEdit}
                className="self-start sm:self-auto px-3.5 py-2 rounded-xl bg-white border border-farm-border hover:border-farm-slate text-xs font-bold text-farm-slate hover:text-farm-forest inline-flex items-center gap-1.5 transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
            )}
          </div>

          {!isEditingIdentity ? (
            /* Clean Read-Only Details Grid */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-farm-cream/70 border border-farm-border/80">
                <p className="text-xs font-medium text-farm-slate flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-farm-emerald" />
                  <span>Full name</span>
                </p>
                <p className="text-sm font-semibold text-farm-forest mt-1.5">
                  {savedName || "Not added yet"}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-farm-cream/70 border border-farm-border/80">
                <p className="text-xs font-medium text-farm-slate flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-farm-emerald" />
                  <span>Phone number</span>
                </p>
                <p className="text-sm font-semibold text-farm-forest mt-1.5">
                  {savedPhone ? `+234 ${savedPhone}` : "Not added yet"}
                </p>
              </div>

              <div className="sm:col-span-2 p-4 rounded-xl bg-farm-mist/40 border border-farm-border/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-farm-slate flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-farm-emerald" />
                    <span>Verified email address</span>
                  </p>
                  <p className="text-sm font-semibold text-farm-forest mt-1">
                    {user?.email}
                  </p>
                </div>
                <span className="self-start sm:self-center px-2.5 py-1 rounded-full bg-white border border-farm-border text-xs font-medium text-farm-emerald">
                  Receipts &amp; alerts
                </span>
              </div>
            </div>
          ) : (
            /* Edit Mode Form */
            <form onSubmit={handleSaveIdentity} noValidate className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="prof-name"
                    className="block text-xs font-bold text-farm-forest mb-1.5"
                  >
                    Full name *
                  </label>
                  <div className="relative">
                    <User
                      aria-hidden="true"
                      className="w-4 h-4 text-farm-slate absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                    <input
                      id="prof-name"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      aria-invalid={Boolean(nameError)}
                      aria-describedby={nameError ? "prof-name-err" : undefined}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (nameError && e.target.value.trim().length >= 2) {
                          setNameError(null);
                        }
                      }}
                      autoFocus
                      className={`w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-xl bg-farm-cream border text-base sm:text-sm text-farm-charcoal focus:border-farm-emerald ${
                        nameError
                          ? "border-farm-terracotta"
                          : "border-farm-border"
                      }`}
                    />
                  </div>
                  {nameError && (
                    <p
                      id="prof-name-err"
                      role="alert"
                      className="text-xs font-medium text-farm-terracotta mt-1"
                    >
                      {nameError}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="prof-phone"
                    className="block text-xs font-bold text-farm-forest mb-1.5"
                  >
                    Phone number (+234)
                  </label>
                  <div className="flex min-h-[44px] rounded-xl bg-farm-cream border border-farm-border overflow-hidden focus-within:border-farm-emerald focus-within:ring-2 focus-within:ring-farm-emerald/25">
                    <span className="px-3 py-2.5 bg-farm-mist/70 border-r border-farm-border text-xs font-bold text-farm-forest flex items-center gap-1 shrink-0">
                      <Phone
                        aria-hidden="true"
                        className="w-3.5 h-3.5 text-farm-emerald"
                      />
                      +234
                    </span>
                    <input
                      id="prof-phone"
                      type="tel"
                      autoComplete="tel-national"
                      value={phone}
                      onChange={(e) =>
                        setPhone(normalizeNigerianPhone(e.target.value))
                      }
                      placeholder="803 555 0194"
                      className="w-full px-3 py-2.5 bg-transparent text-base sm:text-sm text-farm-charcoal focus:outline-none"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="prof-email"
                    className="block text-xs font-bold text-farm-forest mb-1.5"
                  >
                    Verified email address
                  </label>
                  <div className="relative">
                    <Mail
                      aria-hidden="true"
                      className="w-4 h-4 text-farm-slate absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                    <input
                      id="prof-email"
                      type="email"
                      readOnly
                      aria-readonly="true"
                      value={user?.email || ""}
                      className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-xl bg-farm-mist/50 border border-farm-border text-base sm:text-sm text-farm-slate"
                    />
                  </div>
                  <p className="text-xs text-farm-slate mt-1">
                    Contact Abuja support if you need to update your login
                    email.
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-farm-border flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={cancelIdentityEdit}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white border border-farm-border text-xs font-bold text-farm-slate hover:text-farm-forest transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!hasIdentityChanges}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-farm-cta text-white text-xs sm:text-sm font-bold shadow-sm disabled:opacity-45 disabled:cursor-not-allowed transition-opacity"
                >
                  Save changes
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Default Seasonal Substitution Preference (Instant Save) */}
        <section className="rounded-2xl bg-white border border-farm-border p-6 sm:p-7 space-y-4">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-farm-border">
            <div className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-xl bg-farm-mist text-farm-emerald flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <div>
                <h3 className="font-serif text-xl font-semibold text-farm-forest">
                  Default Seasonal Substitution Rule
                </h3>
                <p className="text-xs text-farm-slate mt-0.5">
                  Auto-selected at checkout and printed on your Abuja packing
                  slips. Saves automatically on selection.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {SUBSTITUTION_PREFERENCES.map((pref) => {
              const active = activeSub === pref.id;
              return (
                <button
                  key={pref.id}
                  type="button"
                  onClick={() => handleSelectSubstitution(pref.id)}
                  aria-pressed={active}
                  className={`p-4 rounded-2xl text-left border transition-all flex items-start gap-3 ${
                    active
                      ? "bg-farm-mist/80 border-2 border-farm-emerald"
                      : "bg-farm-cream/50 border-farm-border hover:border-farm-sage"
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full mt-0.5 flex items-center justify-center shrink-0 ${
                      active
                        ? "bg-farm-forest text-white"
                        : "border border-farm-border bg-white"
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                  </span>
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-farm-forest leading-snug">
                      {pref.title}
                    </p>
                    <p className="text-[11px] text-farm-slate mt-1 leading-relaxed">
                      {pref.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Transactional Email Notification Preferences (Instant Toggle Save) */}
        <section className="rounded-2xl bg-white border border-farm-border p-6 sm:p-7 space-y-4">
          <div className="flex items-start gap-3 pb-4 border-b border-farm-border">
            <span className="w-9 h-9 rounded-xl bg-farm-mist text-farm-emerald flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-serif text-xl font-semibold text-farm-forest">
                Email Notification Preferences
              </h3>
              <p className="text-xs text-farm-slate mt-0.5">
                Choose which weekly schedule reminders we send to{" "}
                <strong className="text-farm-forest">{user?.email}</strong>.
                Changes save immediately.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-farm-cream border border-farm-border">
              <div>
                <p className="text-xs sm:text-sm font-bold text-farm-forest">
                  Thursday Cut-Off Reminder
                </p>
                <p className="text-[11px] text-farm-slate mt-0.5">
                  A friendly email Thursday afternoon before the 6:00 PM WAT
                  lock if you want to pause or change slots.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={cutoffReminder}
                aria-label="Toggle Thursday cut-off reminder emails"
                onClick={() =>
                  handleToggleEmailPref("cutoffReminder", !cutoffReminder)
                }
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                  cutoffReminder ? "bg-farm-forest" : "bg-farm-border"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                    cutoffReminder ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-farm-cream border border-farm-border">
              <div>
                <p className="text-xs sm:text-sm font-bold text-farm-forest">
                  Dispatch Milestone Alerts
                </p>
                <p className="text-[11px] text-farm-slate mt-0.5">
                  Email status updates when your Abuja box is Packed, Out for
                  Delivery, and Delivered.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={dispatchUpdates}
                aria-label="Toggle dispatch milestone alert emails"
                onClick={() =>
                  handleToggleEmailPref("dispatchUpdates", !dispatchUpdates)
                }
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                  dispatchUpdates ? "bg-farm-forest" : "bg-farm-border"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                    dispatchUpdates ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-farm-mist/50 border border-farm-border/80">
              <div>
                <p className="text-xs sm:text-sm font-bold text-farm-forest">
                  Payment Receipts &amp; Refund Confirmations
                </p>
                <p className="text-[11px] text-farm-slate mt-0.5">
                  Sent automatically after every confirmed payment or refund.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-white border border-farm-border text-xs font-medium text-farm-emerald shrink-0">
                Always on
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Right Rail: Security & Account Summary (lg:col-span-4) */}
      <aside className="lg:col-span-4 space-y-5">
        {/* Password & Account Security */}
        <div className="rounded-2xl bg-white border border-farm-border p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-farm-mist text-farm-emerald flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-serif text-lg font-semibold text-farm-forest leading-tight">
                Account Security
              </h3>
              <p className="text-[11px] text-farm-slate">
                Password &amp; email verification
              </p>
            </div>
          </div>

          {resetEmailSent ? (
            <div className="p-3.5 rounded-2xl bg-farm-mist border border-farm-sage/30 text-xs text-farm-forest space-y-1.5">
              <p className="font-bold text-farm-emerald flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>Reset Link Queued</span>
              </p>
              <p className="text-farm-charcoal leading-relaxed">
                Check <strong>{user?.email}</strong> to set a new password.
              </p>
            </div>
          ) : (
            <>
              <p className="text-xs text-farm-slate leading-relaxed">
                Need to update your password? We can send a secure one-time
                reset link straight to your verified email.
              </p>
              <button
                type="button"
                onClick={handleRequestPasswordReset}
                className="w-full py-2.5 px-4 rounded-xl bg-farm-cream border border-farm-border hover:border-farm-forest text-xs font-bold text-farm-forest transition-colors"
              >
                Email Password Reset Link
              </button>
            </>
          )}
        </div>

        {/* Account Snapshot & Session Control */}
        <div className="rounded-2xl bg-white border border-farm-border p-6 space-y-4">
          <h3 className="font-serif text-lg font-semibold text-farm-forest">
            Account Snapshot
          </h3>

          <div className="grid grid-cols-2 gap-2.5 text-center">
            <Link
              href="/dashboard/orders"
              className="p-3.5 rounded-2xl bg-farm-cream border border-farm-border hover:border-farm-sage transition-colors"
            >
              <span className="font-serif text-xl font-bold text-farm-forest block">
                {orders.length}
              </span>
              <span className="text-[11px] font-semibold text-farm-slate">
                Orders
              </span>
            </Link>
            <Link
              href="/dashboard/addresses"
              className="p-3.5 rounded-2xl bg-farm-cream border border-farm-border hover:border-farm-sage transition-colors"
            >
              <span className="font-serif text-xl font-bold text-farm-forest block">
                {savedAddresses.length}
              </span>
              <span className="text-[11px] font-semibold text-farm-slate">
                Addresses
              </span>
            </Link>
          </div>

          <div className="pt-3 border-t border-farm-border">
            <button
              type="button"
              onClick={() => {
                signOut();
                showToast("Signed out of your Farm Rich account.");
                router.push("/");
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-farm-terracottaTint border border-farm-terracotta/30 hover:bg-farm-terracotta hover:text-white text-xs font-bold text-farm-terracotta transition-colors inline-flex items-center justify-center gap-2"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out of This Device</span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
