"use client";

import type { RefObject } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PendingButton } from "@/components/ui/pending-button";
import { useSignOut } from "../hooks";

type SignOutDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * Where focus goes when the dialog closes without signing out. Needed when
   * the dialog was opened from a menu or popover that has since closed, so
   * its own trigger is gone.
   */
  returnFocusTo?: RefObject<HTMLElement | null>;
};

/**
 * Confirms signing out. The API signs the user out of every device, so the
 * dialog says so before they commit.
 */
export function SignOutDialog({ open, onOpenChange, returnFocusTo }: SignOutDialogProps) {
  const signOut = useSignOut();
  return (
    <Dialog open={open} onOpenChange={(next) => (signOut.isPending ? undefined : onOpenChange(next))}>
      <DialogContent
        showCloseButton={false}
        className="gap-0 rounded-2xl p-0 sm:max-w-104"
        onCloseAutoFocus={(event) => {
          if (returnFocusTo?.current) {
            event.preventDefault();
            returnFocusTo.current.focus();
          }
        }}
      >
        <DialogHeader className="gap-2 p-5">
          <DialogTitle className="text-xl font-medium">Sign out of Paysplit?</DialogTitle>
          <DialogDescription className="text-sm text-slate-600">
            If you sign out, you&apos;ll need to sign in again to access your account. This signs you out on all your devices.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="m-0 grid grid-cols-2 gap-3 rounded-b-2xl border-t border-slate-200 bg-card p-5 sm:flex-none">
          <Button variant="outline" size="lg" className="bg-card font-normal" onClick={() => onOpenChange(false)} disabled={signOut.isPending}>
            Cancel
          </Button>
          <PendingButton size="lg" className="font-normal" onClick={() => signOut.mutate()} pending={signOut.isPending} pendingLabel="Signing out…">
            Sign out
          </PendingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
