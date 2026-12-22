import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { authCookieName } from "@/lib/auth";

export default async function HomePage() {
  // The dashboard guard validates the session and clears expired cookies.
  const session = (await cookies()).get(authCookieName);
  redirect(session?.value ? "/dashboard" : "/login");
}
