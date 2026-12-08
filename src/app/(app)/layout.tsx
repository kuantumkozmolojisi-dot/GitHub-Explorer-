import type { ReactNode } from "react";
import { requireOwner } from "@/lib/auth/guard";
import { AppShell } from "@/components/app/app-shell";

export default async function PrivateAppLayout({ children }: { children: ReactNode }) {
  const user = await requireOwner();
  return <AppShell email={user.email ?? "GitHub Explorer owner"}>{children}</AppShell>;
}
