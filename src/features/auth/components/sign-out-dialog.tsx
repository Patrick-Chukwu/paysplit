"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PendingButton } from "@/components/ui/pending-button";
import { useSignOut } from "../hooks";

type SignOutDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * Confirms signing out. The API signs the user out of every device, so the
 * dialog says so before they commit.
 */
export function SignOutDialog({ open, onOpenChange }: SignOutDialogProps) {
  const signOut = useSignOut();
  return (
    <Dialog open={open} onOpenChange={(next) => (signOut.isPending ? undefined : onOpenChange(next))}>
      <DialogContent className="rounded-3xl p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">Sign out of PaySplit?</DialogTitle>
          <DialogDescription>You will be signed out on all your devices.</DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-3 sm:justify-stretch">
          <Button variant="outline" size="lg" className="flex-1" onClick={() => onOpenChange(false)} disabled={signOut.isPending}>
            Stay signed in
          </Button>
          <PendingButton size="lg" className="flex-1" onClick={() => signOut.mutate()} pending={signOut.isPending} pendingLabel="Signing out…">
            Sign out
          </PendingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
