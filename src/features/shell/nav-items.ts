import { HistoryIcon, HouseIcon, SplitIcon, WalletCardsIcon, type LucideIcon } from "lucide-react";

export type NavItem = {
  href: string;
  /** Label in the desktop top nav. */
  label: string;
  /** Label under the icon in the mobile tab bar, as the designs shorten it. */
  shortLabel: string;
  icon: LucideIcon;
};

/** The app's four sections, rendered by both the desktop nav and the mobile tab bar. */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/dashboard", label: "Dashboard", shortLabel: "Home", icon: HouseIcon },
  { href: "/transactions", label: "Transactions", shortLabel: "History", icon: HistoryIcon },
  // Destination holds both wallets and beneficiaries, split by tabs on the page.
  { href: "/destinations", label: "Destination", shortLabel: "Destination", icon: WalletCardsIcon },
  { href: "/split-rules", label: "Split Rules", shortLabel: "Split Rules", icon: SplitIcon },
];

/** Whether a nav item is the current section, including its sub-pages. */
export function isNavItemActive(item: NavItem, pathname: string): boolean {
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
