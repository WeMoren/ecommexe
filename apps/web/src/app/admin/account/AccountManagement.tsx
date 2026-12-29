"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  UserRound,
  ShieldCheck,
  Save,
  LockKeyhole,
  AlertCircle,
  CheckCircle2,
  Camera,
  Trash2,
} from "lucide-react";
import styles from "./account.module.css";


const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

type Admin = {
  id: string;
  fullName: string;
  email: string;
  role: string;
  avatarUrl?: string | null;
};

export default function AccountManagement() {
  const router = useRouter();

  const [admin, setAdmin] = useState<Admin | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const avatarObjectUrl = useRef<string | null>(null);

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const [avatarMessage, setAvatarMessage] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadAccount() {
      try {
        const response = await fetch(`${API_URL}/api/admin/auth/me`, {
          credentials: "include",
          cache: "no-store",
        });

        if (response.status === 401) {
          router.replace("/admin/login");
          return;
        }

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load your account.");
        }

        if (active) {
          setAdmin(result.admin);
          setFullName(result.admin.fullName);
          setEmail(result.admin.email);
        }
      } catch (error) {
        if (active) {
          setProfileError(
            error instanceof Error
              ? error.message
              : "Unable to load your account."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadAccount();

    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
  return () => {
    if (avatarObjectUrl.current) {
      URL.revokeObjectURL(avatarObjectUrl.current);
    }
  };
}, []);


function handleAvatarSelection(event: React.ChangeEvent<HTMLInputElement>) {
  const file = event.target.files?.[0];

  setAvatarError("");
  setAvatarMessage("");

  if (!file) return;

  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

  if (!allowedTypes.includes(file.type)) {
    setAvatarError("Choose a JPEG, PNG, or WebP image.");
    event.target.value = "";
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    setAvatarError("Image must be 5 MB or smaller.");
    event.target.value = "";
    return;
  }

  if (avatarObjectUrl.current) {
    URL.revokeObjectURL(avatarObjectUrl.current);
  }

  const previewUrl = URL.createObjectURL(file);
  avatarObjectUrl.current = previewUrl;

  setAvatarFile(file);
  setAvatarPreview(previewUrl);
}

function clearAvatarSelection() {
  if (avatarObjectUrl.current) {
    URL.revokeObjectURL(avatarObjectUrl.current);
    avatarObjectUrl.current = null;
  }

  setAvatarFile(null);
  setAvatarPreview("");

  if (avatarInputRef.current) {
    avatarInputRef.current.value = "";
  }
}

async function handleAvatarUpload() {
  if (!avatarFile) return;

  setAvatarError("");
  setAvatarMessage("");
  setUploadingAvatar(true);

  try {
    const formData = new FormData();
    formData.append("image", avatarFile);

    const response = await fetch(`${API_URL}/api/admin/auth/avatar`, {
      method: "POST",
      credentials: "include",
      body: formData,
    });

    if (response.status === 401) {
      router.replace("/admin/login");
      return;
    }

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "Unable to upload profile picture.");
    }

    setAdmin(result.admin);
    clearAvatarSelection();
    setAvatarMessage(result.message);
  } catch (error) {
    setAvatarError(
      error instanceof Error
        ? error.message
        : "Unable to upload profile picture."
    );
  } finally {
    setUploadingAvatar(false);
  }
}

async function handleAvatarRemoval() {
  setAvatarError("");
  setAvatarMessage("");
  setRemovingAvatar(true);

  try {
    const response = await fetch(`${API_URL}/api/admin/auth/avatar`, {
      method: "DELETE",
      credentials: "include",
    });

    if (response.status === 401) {
      router.replace("/admin/login");
      return;
    }

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "Unable to remove profile picture.");
    }

    setAdmin(result.admin);
    clearAvatarSelection();
    setAvatarMessage(result.message);
  } catch (error) {
    setAvatarError(
      error instanceof Error
        ? error.message
        : "Unable to remove profile picture."
    );
  } finally {
    setRemovingAvatar(false);
  }
}

  async function handleProfileUpdate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError("");
    setProfileMessage("");

    setSavingProfile(true);

    try {
      const response = await fetch(`${API_URL}/api/admin/auth/profile`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email }),
      });

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to update your profile.");
      }

      setAdmin(result.admin);
      setFullName(result.admin.fullName);
      setEmail(result.admin.email);
      setProfileMessage(result.message);
    } catch (error) {
      setProfileError(
        error instanceof Error
          ? error.message
          : "Unable to update your profile."
      );
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordChange(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError("");
    setPasswordMessage("");

    if (newPassword !== confirmPassword) {
      setPasswordError("The new passwords do not match.");
      return;
    }

    if (newPassword.length < 12) {
      setPasswordError("Your new password must contain at least 12 characters.");
      return;
    }

    setChangingPassword(true);

    try {
      const response = await fetch(
        `${API_URL}/api/admin/auth/change-password`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ currentPassword, newPassword }),
        }
      );

      if (response.status === 401) {
        const result = await response.json();
        throw new Error(result.message || "Current password is incorrect.");
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to change your password.");
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMessage(result.message);

      window.setTimeout(() => {
        router.replace("/admin/login");
      }, 1800);
    } catch (error) {
      setPasswordError(
        error instanceof Error
          ? error.message
          : "Unable to change your password."
      );
    } finally {
      setChangingPassword(false);
    }
  }

  if (loading) {
    return <div className={styles.loading}>Loading account details...</div>;
  }

  return (
    <div className={styles.wrapper}>
      <section className={styles.card}>
        <div className={styles.cardHeading}>
          <div className={styles.headingIcon}>
            <UserRound size={20} />
          </div>
          <div>
            <h2>Profile information</h2>
            <p>Update the name and email associated with your admin account.</p>
          </div>
        </div>

        <div className={styles.accountIdentity}>
            <div className={styles.avatarPreview}>
                {avatarPreview || admin?.avatarUrl ? (
                <img
                    src={avatarPreview || admin?.avatarUrl || ""}
                    alt="Profile picture"
                    />
                ) : (
                admin?.fullName?.charAt(0)?.toUpperCase() || "A"
                )}
            </div>

            <div className={styles.avatarDetails}>
                <strong>{admin?.fullName}</strong>
                <span>
                {admin?.role === "super_admin" ? "Super Admin" : "Admin"}
                </span>
                <small>JPEG, PNG or WebP. Maximum size: 5 MB.</small>
            </div>
            </div>

            <input
            ref={avatarInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleAvatarSelection}
            className={styles.hiddenFileInput}
            />

            <div className={styles.avatarActions}>
            <button
                type="button"
                className={styles.avatarActionButton}
                onClick={() => avatarInputRef.current?.click()}
                disabled={uploadingAvatar || removingAvatar}
            >
                <Camera size={16} />
                Choose photo
            </button>

            {avatarFile && (
                <button
                type="button"
                className={styles.avatarActionButton}
                onClick={handleAvatarUpload}
                disabled={uploadingAvatar || removingAvatar}
                >
                <Save size={16} />
                {uploadingAvatar ? "Uploading..." : "Upload photo"}
                </button>
            )}

            {(admin?.avatarUrl || avatarFile) && (
                <button
                type="button"
                className={styles.removeAvatarButton}
                onClick={handleAvatarRemoval}
                disabled={uploadingAvatar || removingAvatar}
                >
                <Trash2 size={16} />
                {removingAvatar ? "Removing..." : "Remove photo"}
                </button>
            )}
            </div>

            {avatarError && (
            <p className={styles.errorMessage}>
                <AlertCircle size={16} />
                {avatarError}
            </p>
            )}

            {avatarMessage && (
            <p className={styles.successMessage}>
                <CheckCircle2 size={16} />
                {avatarMessage}
            </p>
            )}

        <form onSubmit={handleProfileUpdate} className={styles.form}>
          <label htmlFor="account-full-name">Full name</label>
          <input
            id="account-full-name"
            type="text"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            maxLength={150}
            autoComplete="name"
            required
          />

          <label htmlFor="account-email">Email address</label>
          <input
            id="account-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            maxLength={255}
            autoComplete="email"
            required
          />

          {profileError && (
            <p className={styles.errorMessage}>
              <AlertCircle size={16} />
              {profileError}
            </p>
          )}

          {profileMessage && (
            <p className={styles.successMessage}>
              <CheckCircle2 size={16} />
              {profileMessage}
            </p>
          )}

          <button type="submit" disabled={savingProfile}>
            <Save size={16} />
            {savingProfile ? "Saving changes..." : "Save profile"}
          </button>
        </form>
      </section>

      <section className={styles.card}>
        <div className={styles.cardHeading}>
          <div className={styles.headingIcon}>
            <LockKeyhole size={20} />
          </div>
          <div>
            <h2>Change password</h2>
            <p>
              Use a strong password that you do not use on other websites.
            </p>
          </div>
        </div>

        <div className={styles.securityNotice}>
          <ShieldCheck size={18} />
          <p>
            Changing your password signs out all active admin sessions.
            You will need to sign in again.
          </p>
        </div>

        <form onSubmit={handlePasswordChange} className={styles.form}>
          <label htmlFor="current-password">Current password</label>
          <input
            id="current-password"
            type="password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            autoComplete="current-password"
            required
          />

          <label htmlFor="new-password">New password</label>
          <input
            id="new-password"
            type="password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            minLength={12}
            autoComplete="new-password"
            required
          />

          <label htmlFor="confirm-password">Confirm new password</label>
          <input
            id="confirm-password"
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            minLength={12}
            autoComplete="new-password"
            required
          />

          <p className={styles.passwordHint}>
            Use at least 12 characters. Maximum password size is 72 UTF-8 bytes.
          </p>

          {passwordError && (
            <p className={styles.errorMessage}>
              <AlertCircle size={16} />
              {passwordError}
            </p>
          )}

          {passwordMessage && (
            <p className={styles.successMessage}>
              <CheckCircle2 size={16} />
              {passwordMessage}
            </p>
          )}

          <button type="submit" disabled={changingPassword}>
            <LockKeyhole size={16} />
            {changingPassword ? "Changing password..." : "Change password"}
          </button>
        </form>
      </section>
    </div>
  );
}