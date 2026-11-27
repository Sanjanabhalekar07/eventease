"use client";

import { useActionState, useRef, useState } from "react";
import { updateProfileAction, type ProfileFormState } from "@/app/profile/actions";

const initialState: ProfileFormState = {};

export function ProfileSettingsForm({ name, email, avatarUrl }: { name: string; email: string; avatarUrl: string }) {
  const [state, formAction, pending] = useActionState(updateProfileAction, initialState);
  const [preview, setPreview] = useState(avatarUrl);
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function uploadAvatar(file?: File) {
    if (!file) return;
    setUploadError("");
    setUploading(true);
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/profile/avatar", { method: "POST", body });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Avatar upload failed.");
      setPreview(result.url);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Avatar upload failed.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return <details className="profile-settings"><summary>Edit profile</summary><form action={formAction} className="profile-settings-form">
    <div className="profile-settings-avatar">
      {preview ? <img src={preview} alt="Profile avatar preview" /> : <span aria-hidden="true">{name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase()}</span>}
      <div><label className="button button-outline profile-upload-button">{uploading ? "Uploading..." : "Choose avatar"}<input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={uploading} onChange={(event) => uploadAvatar(event.target.files?.[0])} /></label><small>JPEG, PNG, WebP, or GIF - up to 5 MB</small></div>
    </div>
    <input type="hidden" name="avatarUrl" value={preview} />
    <label>Name<input name="name" type="text" defaultValue={name} minLength={2} maxLength={80} required /></label>
    <label>Email<input type="email" value={email} readOnly /></label>
    {(uploadError || state.error) && <p className="form-error" role="alert">{uploadError || state.error}</p>}
    <button className="button button-dark" type="submit" disabled={pending || uploading}>{pending ? "Saving..." : "Save changes"}</button>
  </form></details>;
}
