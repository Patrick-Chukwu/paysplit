import type { Metadata } from "next";
import { WelcomeModal } from "@/features/auth/components/welcome-modal";

export const metadata: Metadata = { title: "Welcome · PaySplit" };

export default function WelcomePage() {
  return <WelcomeModal />;
}
