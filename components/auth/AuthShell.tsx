"use client";

import type { ReactNode } from "react";
import { ProductStory } from "@/components/home/ProductStory";
import { MotionSwitch } from "@/components/SiteMotion";
import { useMotionSetting } from "@/lib/motion";
import { LightSweep } from "@/components/LightSweep";
import Image from "next/image";
import { ArrowDown, ArrowLeft, KeyRound } from "lucide-react";
import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import "./auth.css";
import "./login.css";

type AuthShellProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  mode: "login" | "register" | "recovery";
  showcase?: ReactNode;
};

function AccountArtwork({ register }: { register: boolean }) {
  return (
    <div className="account-art" aria-hidden="true">
      <LightSweep />
      {register ? (
        <>
          <div className="account-collection">
            <Image src="/materials/iphone/2026/18-pro/burgundy.png" alt="" width={940} height={1112} sizes="(max-width: 880px) 180px, 820px" priority />
            <Image src="/materials/apple-watch/2026/ultra-4/natural-titanium.webp" alt="" width={450} height={450} sizes="(max-width: 880px) 72px, 212px" priority />
          </div>
          <p>Знайте техніку.<br /><span>Радьте впевнено.</span></p>
        </>
      ) : (
        <Image className="account-duo" src="/materials/iphone/2026/duo/iphone-duo-night-sky.png" alt="" width={940} height={1112} sizes="(max-width: 880px) 360px, 824px" priority />
      )}
    </div>
  );
}

export function AuthShell({ title, subtitle, mode, showcase, children }: AuthShellProps) {
  const motion = useMotionSetting();

  return (
    <>
    <main id="sign-in" className="auth-shell login-page" data-mode={mode} data-motion={motion}>
      <header className="login-top">
        <BrandMark href="/login" size="sm" className="!p-0 !rounded-md" imageClassName="login-logo" />
        {mode === "login" ? (
          <span className="login-brand-label">Навчальний портал</span>
        ) : (
          <Link className="account-back focus-ring" href="/login">
            <ArrowLeft size={16} aria-hidden="true" /> До входу
          </Link>
        )}
        <MotionSwitch className="login-motion" />
      </header>
      <div className="login-layout">
        <section className="login-card" aria-labelledby="auth-title">
          <header className="auth-heading">
            {mode === "recovery" ? <KeyRound className="account-key" size={34} aria-hidden="true" /> : (
              <div className="login-pineapple" aria-hidden="true" />
            )}
            <h1 id="auth-title">{title}</h1>
            <p>{subtitle}</p>
          </header>
          {children}
        </section>
        {showcase ?? <AccountArtwork register={mode === "register"} />}
      </div>
      {mode === "login" && <a href="#product-story" className="login-explore focus-ring">
        Техніка зблизька <ArrowDown size={16} aria-hidden="true" />
      </a>}
    </main>
    {mode === "login" && <ProductStory login />}
    </>
  );
}
