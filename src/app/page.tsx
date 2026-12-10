import { redirect } from "next/navigation";

/** There is no landing page in this app: the root goes to the dashboard, and the route guard sends anyone signed out to sign-in. */
export default function Home() {
  redirect("/dashboard");
}
