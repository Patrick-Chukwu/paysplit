"use client";

import { useMutation } from "@tanstack/react-query";
import { Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FormAlert } from "@/components/ui/form-alert";
import { PendingButton } from "@/components/ui/pending-button";
import { formatKobo } from "@/lib/money";
import { deleteWallet } from "../api";
import { toWalletFormError } from "../errors";
import { useRefreshAfterWalletChange } from "../hooks";
import type { WalletDetail } from "../schemas";

/**
 * Deletes a wallet after confirmation. A wallet holding money cannot be
 * deleted, so the dialog explains that and offers no delete button.
 */
export function DeleteWalletDialog({ wallet }: { wallet: WalletDetail }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const refresh = useRefreshAfterWalletChange();
  const mutation = useMutation({ mutationFn: () => deleteWallet(wallet.id) });
  const hasMoney = wallet.balance !== 0;

  async function confirm() {
    try {
      await mutation.mutateAsync();
      await refresh();
      toast.success(`${wallet.name} deleted.`);
      router.replace("/destinations?tab=wallets");
    } catch {
      // The message is shown from mutation.error below.
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) mutation.reset();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="destructive" size="lg">
          <Trash2Icon aria-hidden="true" />
          Delete wallet
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-3xl p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">{hasMoney ? "This wallet still holds money" : `Delete ${wallet.name}?`}</DialogTitle>
          <DialogDescription>
            {hasMoney
              ? `Move the ${formatKobo(wallet.balance)} in ${wallet.name} back to your salary account first. Only an empty wallet can be deleted.`
              : "Its split rule will be deleted too. This cannot be undone."}
          </DialogDescription>
        </DialogHeader>
        {mutation.isError ? <FormAlert>{toWalletFormError(mutation.error, "delete").message}</FormAlert> : null}
        <DialogFooter className="gap-3 sm:justify-stretch">
          <Button variant="outline" size="lg" className="flex-1" onClick={() => setOpen(false)}>
            {hasMoney ? "Close" : "Keep wallet"}
          </Button>
          {hasMoney ? null : (
            <PendingButton variant="destructive" size="lg" className="flex-1" onClick={confirm} pending={mutation.isPending} pendingLabel="Deleting…">
              Delete wallet
            </PendingButton>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
