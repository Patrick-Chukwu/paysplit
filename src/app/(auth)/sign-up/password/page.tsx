import type { Metadata } from "next";
import { CreatePasswordStep } from "@/features/auth/components/flow-steps";

export const metadata: Metadata = { title: "Create a password · PaySplit" };

export default function CreatePasswordPage() {
  return <CreatePasswordStep />;
}
