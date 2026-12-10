"use client";

import { PencilIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { updateWallet } from "../api";
import { useRefreshAfterWalletChange } from "../hooks";
import type { Wallet } from "../schemas";
import { WalletForm } from "./wallet-form";

export function EditWalletDialog({ wallet }: { wallet: Wallet }) {
  const [open, setOpen] = useState(false);
  const refresh = useRefreshAfterWalletChange();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="lg">
          <PencilIcon aria-hidden="true" />
          Edit wallet
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl p-6 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-center text-xl font-semibold">Edit wallet</DialogTitle>
          <DialogDescription className="text-center">Change the name, category, target or colour.</DialogDescription>
        </DialogHeader>
        {open ? (
          <WalletForm
            wallet={wallet}
            onSubmit={(values) => updateWallet(wallet.id, values)}
            onSaved={(saved) => {
              void refresh();
              setOpen(false);
              toast.success(`${saved.name} updated.`);
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
