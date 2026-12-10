"use client";

import { useMutation } from "@tanstack/react-query";
import { CameraIcon, Trash2Icon } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import { toast } from "sonner";
import { PendingButton } from "@/components/ui/pending-button";
import type { User } from "@/features/auth/types";
import { removeProfileImage, uploadProfileImage } from "../api";
import { toProfileFormError } from "../errors";
import { useRefreshProfile } from "../hooks";
import { PROFILE_IMAGE_TYPES, profileImageSchema } from "../schemas";
import { UserAvatar } from "./user-avatar";

/** The profile photo with buttons to upload a new one or remove it. */
export function ProfilePhoto({ user }: { user: User }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const refresh = useRefreshProfile();
  const [error, setError] = useState<string | null>(null);
  const upload = useMutation({ mutationFn: uploadProfileImage });
  const remove = useMutation({ mutationFn: removeProfileImage });
  const busy = upload.isPending || remove.isPending;

  async function onFileChosen(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Cleared so choosing the same file again still fires a change.
    event.target.value = "";
    if (!file) return;
    const parsed = profileImageSchema.safeParse(file);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Choose a different photo.");
      return;
    }
    setError(null);
    try {
      await upload.mutateAsync(parsed.data);
      await refresh();
      toast.success("Profile photo updated.");
    } catch (uploadError) {
      setError(toProfileFormError(uploadError, "profile-image").message);
    }
  }

  async function onRemove() {
    setError(null);
    try {
      await remove.mutateAsync();
      await refresh();
      toast.success("Profile photo removed.");
    } catch (removeError) {
      setError(toProfileFormError(removeError, "profile-image").message);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <UserAvatar firstName={user.firstName} lastName={user.lastName} imageUrl={user.profileImageUrl} className="size-20 text-xl" />
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <PendingButton
            type="button"
            variant="outline"
            size="lg"
            className="h-11 border-primary text-primary"
            onClick={() => inputRef.current?.click()}
            pending={upload.isPending}
            pendingLabel="Uploading…"
            disabled={busy}
            aria-describedby="profile-photo-hint"
          >
            <CameraIcon aria-hidden="true" />
            {user.profileImageUrl ? "Change profile photo" : "Add profile photo"}
          </PendingButton>
          {user.profileImageUrl ? (
            <PendingButton type="button" variant="ghost" size="lg" className="h-11" onClick={onRemove} pending={remove.isPending} pendingLabel="Removing…" disabled={busy}>
              <Trash2Icon aria-hidden="true" />
              Remove photo
            </PendingButton>
          ) : null}
        </div>
        <p id="profile-photo-hint" className="text-sm text-muted-foreground">
          PNG, JPG or WebP, up to 5MB.
        </p>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
      {/* Opened by the button above, which carries the label and focus. */}
      <input ref={inputRef} type="file" accept={PROFILE_IMAGE_TYPES.join(",")} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={onFileChosen} />
    </div>
  );
}
