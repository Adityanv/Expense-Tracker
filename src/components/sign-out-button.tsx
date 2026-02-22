"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import * as React from "react";

export function SignOutButton() {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  const onSignOut = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const supabase = createSupabaseBrowser();
      await supabase.auth.signOut();
      router.replace("/login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button onClick={onSignOut} disabled={loading}>
      {loading ? "Signing out…" : "Sign out"}
    </Button>
  );
}
