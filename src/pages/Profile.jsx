import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Pencil,
  Check,
  X,
  Mail,
  CalendarDays,
  ShieldCheck,
  LockKeyhole,
  Globe,
  Info,
  LogOut,
  LoaderCircle,
} from "lucide-react";
import { useAuth } from "../context/Auth";

export default function Profile() {
  const { user, rename, logout, updateProfilePicture } = useAuth();

  const nav = useNavigate();
  const fileInput = useRef(null);

  const [name, setName] = useState(user?.name || user?.displayName || "");

  const [editingUsername, setEditingUsername] = useState(false);
  const [editingEmail, setEditingEmail] = useState(false);

  const [emailDraft, setEmailDraft] = useState(user?.email || "");

  const [preview, setPreview] = useState(
    user?.profileImageUrl || user?.profile_image_url || "",
  );

  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [showPrivacyInfo, setShowPrivacyInfo] = useState(false);
  const [privateProfile, setPrivateProfile] = useState(false);
  const [showActivity, setShowActivity] = useState(true);

  const email = user?.email || "";

  const joinedDate =
    user?.createdAt || user?.created
      ? new Date(user.createdAt || user.created).toLocaleDateString()
      : "Not available";

  useEffect(() => {
    setName(user?.name || user?.displayName || "");
    setEmailDraft(user?.email || "");

    setPreview(user?.profileImageUrl || user?.profile_image_url || "");
  }, [
    user?.name,
    user?.displayName,
    user?.email,
    user?.profileImageUrl,
    user?.profile_image_url,
  ]);

  const initials = (name.trim() || email.split("@")[0] || "U")
    .charAt(0)
    .toUpperCase();

  async function handleImageSelect(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    setMessage("");

    if (!file.type.startsWith("image/")) {
      setMessage("Choose a valid image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("Image must be 5 MB or less.");
      event.target.value = "";
      return;
    }

    if (typeof updateProfilePicture !== "function") {
      setMessage("Profile picture upload is not configured in Auth context.");
      event.target.value = "";
      return;
    }

    setSaving(true);

    try {
      const imageData = await new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
          if (typeof reader.result !== "string") {
            reject(new Error("Could not read image."));
            return;
          }

          resolve(reader.result);
        };

        reader.onerror = () => {
          reject(new Error("Could not read image."));
        };

        reader.readAsDataURL(file);
      });

      // Save the image through the backend.
      // Do not update the preview permanently until saving succeeds.
      await updateProfilePicture(imageData);

      setPreview(imageData);
      setMessage("Profile picture saved successfully.");
    } catch (error) {
      setMessage(error?.message || "Could not save profile picture.");
    } finally {
      setSaving(false);
      event.target.value = "";
    }
  }

  async function saveUsername() {
    const trimmed = name.trim();
    const currentName = user?.name || user?.displayName || "";

    if (!trimmed) {
      setMessage("Username cannot be empty.");
      setName(currentName);
      return false;
    }

    if (trimmed.length > 80) {
      setMessage("Username must be 80 characters or fewer.");
      return false;
    }

    if (trimmed === currentName) {
      setEditingUsername(false);
      return true;
    }

    setSaving(true);
    setMessage("");

    try {
      await rename(trimmed);

      setName(trimmed);
      setEditingUsername(false);
      setMessage("Username updated successfully.");

      return true;
    } catch (error) {
      setMessage(error?.message || "Could not update username.");

      setName(currentName);

      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    try {
      await logout();
    } finally {
      nav("/login");
    }
  }

  function cancelUsernameEdit() {
    setName(user?.name || user?.displayName || "");
    setEditingUsername(false);
    setMessage("");
  }

  function handleEmailEdit() {
    setEmailDraft(email);
    setEditingEmail(true);

    setMessage(
      "Email changes are not saved because an email-update endpoint is not configured.",
    );
  }

  function cancelEmailEdit() {
    setEmailDraft(email);
    setEditingEmail(false);
    setMessage("");
  }

  return (
    <div className="mt-2 flex w-full justify-center pb-8">
      <div className="w-full max-w-2xl">
        {/* Page heading */}
        <div className="mb-7 text-center">
          <h1 className="text-2xl font-semibold">My Profile</h1>

          <p className="mt-1 text-sm text-mute">
            Manage your profile and privacy settings.
          </p>
        </div>

        {/* Profile card */}
        <section className="rounded-2xl border border-line bg-panel p-5 sm:p-6">
          {/* Profile header */}
          <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:items-center sm:text-left">
            {preview ? (
              <img
                src={preview}
                alt="Profile"
                className="h-24 w-24 shrink-0 rounded-full border border-line object-cover"
              />
            ) : (
              <div
                aria-label={`Profile avatar for ${name || "user"}`}
                className="grid h-24 w-24 shrink-0 place-items-center rounded-full bg-peach text-4xl font-semibold text-black"
              >
                {initials}
              </div>
            )}

            <div className="min-w-0">
              <h2 className="break-words text-xl font-semibold">
                {name.trim() || "Your username"}
              </h2>

              <p className="mt-1 break-all text-sm text-mute">{email}</p>

              <p className="mt-2 flex items-center gap-2 text-xs text-mute">
                <CalendarDays size={14} />
                Joined {joinedDate}
              </p>

              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={saving}
                className="mt-3 rounded-full border border-line px-4 py-2 text-sm transition hover:bg-card disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Saving..." : "Change profile picture"}
              </button>

              <input
                ref={fileInput}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleImageSelect}
                className="hidden"
              />
            </div>
          </div>

          <div className="my-6 border-t border-line" />

          {/* Username */}
          <div className="border-b border-line pb-4">
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor="profile-handle"
                className="block text-sm font-medium"
              >
                Username
              </label>

              {!editingUsername && (
                <button
                  type="button"
                  onClick={() => {
                    setName(user?.name || user?.displayName || "");
                    setEditingUsername(true);
                    setMessage("");
                  }}
                  aria-label="Change username"
                  title="Change username"
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-mute transition hover:bg-card hover:text-white"
                >
                  <Pencil size={15} />
                </button>
              )}
            </div>

            <div className="mt-2 flex items-center gap-2">
              <input
                id="profile-handle"
                type="text"
                maxLength={80}
                value={name}
                readOnly={!editingUsername}
                onChange={(event) => setName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && editingUsername && !saving) {
                    event.preventDefault();
                    saveUsername();
                  }

                  if (event.key === "Escape") {
                    cancelUsernameEdit();
                  }
                }}
                placeholder="@username"
                className="min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-white outline-none ring-0 focus:outline-none focus:ring-0"
              />

              {editingUsername && (
                <>
                  <button
                    type="button"
                    onClick={saveUsername}
                    disabled={saving}
                    aria-label="Save username"
                    title="Save username"
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-peach text-black disabled:opacity-60"
                  >
                    {saving ? (
                      <LoaderCircle size={15} className="animate-spin" />
                    ) : (
                      <Check size={15} />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={cancelUsernameEdit}
                    disabled={saving}
                    aria-label="Cancel username edit"
                    title="Cancel"
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-mute disabled:opacity-60"
                  >
                    <X size={15} />
                  </button>
                </>
              )}
            </div>

            <p className="mt-2 text-xs text-mute">
              This name will appear on your Sangeet profile.
            </p>
          </div>

          {/* Email address */}
          <div className="border-b border-line py-5">
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor="profile-email"
                className="block text-sm font-medium"
              >
                Email address
              </label>

              {!editingEmail && (
                <button
                  type="button"
                  onClick={handleEmailEdit}
                  aria-label="Change email address"
                  title="Change email address"
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-mute transition hover:bg-card hover:text-white"
                >
                  <Pencil size={15} />
                </button>
              )}
            </div>

            <div className="mt-2 flex items-center gap-3">
              <Mail size={17} className="shrink-0 text-mute" />

              {editingEmail ? (
                <>
                  <input
                    id="profile-email"
                    type="email"
                    value={emailDraft}
                    onChange={(event) => setEmailDraft(event.target.value)}
                    className="min-w-0 flex-1 border-0 bg-transparent p-0 text-sm outline-none focus:ring-0"
                    aria-label="New email address"
                  />

                  <button
                    type="button"
                    onClick={() => {
                      setEditingEmail(false);
                      setMessage(
                        "Email changes are not saved because an email-update endpoint is not configured.",
                      );
                    }}
                    aria-label="Finish email edit"
                    title="Finish"
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-mute"
                  >
                    <Check size={15} />
                  </button>

                  <button
                    type="button"
                    onClick={cancelEmailEdit}
                    aria-label="Cancel email edit"
                    title="Cancel"
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-mute"
                  >
                    <X size={15} />
                  </button>
                </>
              ) : (
                <span className="break-all text-sm">{email}</span>
              )}
            </div>

            <p className="mt-2 text-xs text-mute">
              Email used for your Sangeet account.
            </p>
          </div>

          {/* Status message */}
          {message && (
            <p
              role="status"
              aria-live="polite"
              className="mt-4 break-words text-sm text-peach"
            >
              {message}
            </p>
          )}

          {/* Privacy settings */}
          <div className="pt-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-start gap-3">
                <ShieldCheck size={21} className="mt-0.5 shrink-0 text-peach" />

                <div>
                  <h2 className="text-lg font-semibold">Privacy Settings</h2>

                  <p className="mt-1 text-sm text-mute">
                    Control your profile and listening activity preferences.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowPrivacyInfo((value) => !value)}
                aria-label="Privacy settings information"
                aria-expanded={showPrivacyInfo}
                title="Privacy settings information"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-mute transition hover:bg-card hover:text-white"
              >
                <Info size={17} />
              </button>
            </div>

            {showPrivacyInfo && (
              <div className="mt-3 rounded-lg border border-line bg-card p-3 text-xs leading-5 text-mute">
                These settings are currently stored only in this page state.
                They are not saved to your account.
              </div>
            )}

            {/* Private profile */}
            <div className="mt-4 flex items-center justify-between gap-4 border-b border-line py-4">
              <div className="flex min-w-0 items-start gap-3">
                <LockKeyhole size={18} className="mt-0.5 shrink-0 text-mute" />

                <div>
                  <p className="text-sm font-medium">Private profile</p>

                  <p className="mt-1 text-xs text-mute">
                    Keep your profile private.
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={privateProfile}
                onClick={() => setPrivateProfile((value) => !value)}
                className={`relative h-6 w-11 shrink-0 rounded-full border border-line transition ${
                  privateProfile ? "bg-peach" : "bg-card"
                }`}
                aria-label="Toggle private profile"
              >
                <span
                  className={`absolute top-0.5 h-4 w-4 rounded-full transition ${
                    privateProfile ? "left-[22px] bg-black" : "left-0.5 bg-mute"
                  }`}
                />
              </button>
            </div>

            {/* Listening activity */}
            <div className="flex items-center justify-between gap-4 py-4">
              <div className="flex min-w-0 items-start gap-3">
                <Globe size={18} className="mt-0.5 shrink-0 text-mute" />

                <div>
                  <p className="text-sm font-medium">Listening activity</p>

                  <p className="mt-1 text-xs text-mute">
                    Allow your listening activity to be visible.
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={showActivity}
                onClick={() => setShowActivity((value) => !value)}
                className={`relative h-6 w-11 shrink-0 rounded-full border border-line transition ${
                  showActivity ? "bg-peach" : "bg-card"
                }`}
                aria-label="Toggle listening activity"
              >
                <span
                  className={`absolute top-0.5 h-4 w-4 rounded-full transition ${
                    showActivity ? "left-[22px] bg-black" : "left-0.5 bg-mute"
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Logout */}
          <div className="mt-2 border-t border-line pt-4">
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-full bg-red-500/10 px-3 py-2 text-sm text-red-400 transition hover:bg-red-500/20"
            >
              <LogOut size={15} />
              Log out
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
