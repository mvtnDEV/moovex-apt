"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

export default function Home() {
  const { currentUser, ready } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    router.replace(
      currentUser ? (currentUser.role === "SUPER_ADMIN" ? "/torre" : "/recepciones") : "/login"
    );
  }, [currentUser, ready, router]);

  return null;
}
