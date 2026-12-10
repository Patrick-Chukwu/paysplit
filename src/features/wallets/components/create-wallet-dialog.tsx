"use client";

import { PlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { createWallet } from "../api";
import { useRefreshAfterWalletChange } from "../hooks";
import { WalletForm } from "./wallet-form";

/** The "Create wallet" button and its form dialog. "Save and create split rule" continues to a new rule for this wallet. */
export function CreateWalletDialog() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const refresh = useRefreshAfterWalletChange();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg">
          <PlusIcon aria-hidden="true" />
          Create wallet
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl p-6 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-center text-xl font-semibold">Create new wallet</DialogTitle>
          <DialogDescription className="text-center">Set money aside for a goal or a bill.</DialogDescription>
        </DialogHeader>
        <WalletForm
          onSubmit={createWallet}
          onSaved={(wallet, intent) => {
            void refresh();
            setOpen(false);
            toast.success(`${wallet.name} created.`);
            if (intent === "save-and-rule") {
              router.push(`/split-rules/new?${new URLSearchParams({ walletId: wallet.id })}`);
            }
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
