"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { watchLearningUpdates } from "@/lib/learning-updates";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  useEffect(() => watchLearningUpdates(() => router.refresh()), [router]);
  return children;
}
