"use client";

import { reviewHome } from "@/lib/review-routing";
import { HomeLink } from "@/components/browse/home-link";
import { useLocalAccess } from "./local-access";

export function AccountEntry({ showRegistration = false }: { showRegistration?: boolean }) {
  const { role } = useLocalAccess();
  return role ? (
    <HomeLink href={reviewHome(role)} variant="secondary">My workspace</HomeLink>
  ) : (
    <>
      <HomeLink href="/login" variant="secondary">Log in</HomeLink>
      {showRegistration && <HomeLink href="/register">Sign up</HomeLink>}
    </>
  );
}
