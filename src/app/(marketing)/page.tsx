import type { Metadata } from "next";
import { LandingHero } from "@/features/marketing/components/landing-hero";

const TITLE = "PaySplit — Split your salary automatically";
const DESCRIPTION = "Split your salary automatically across wallets and beneficiaries.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website", siteName: "PaySplit", locale: "en_NG" },
  twitter: { card: "summary", title: TITLE, description: DESCRIPTION },
};

export default function LandingPage() {
  return (
    <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col outline-none">
      <LandingHero />
    </main>
  );
}
