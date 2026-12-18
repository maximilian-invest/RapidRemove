"use client";
/* RapidRemove — OpenAI-Pixel (ChatGPT Ads) im Root-Layout. Gleiche Regeln wie <MetaPixel />:
   startet erst mit Einwilligung (auch wenn sie später kommt → "rr:consent-changed"), schaltet bei
   Widerruf ab und zählt Client-Navigationen als page_viewed. Kein Tracking in Admin/Partner/Dashboard. */
import React from "react";
import { usePathname } from "next/navigation";
import { initOpenAIPixel, oaiPageView } from "@/lib/openaiPixel";

export default function OpenAIPixel() {
  const pathname = usePathname() || "/";
  const isAdmin = /^\/(admin|partner|my-reviews)(\/|$)/.test(pathname);
  const counted = React.useRef(null);
  const pathRef = React.useRef(pathname);
  React.useEffect(() => { pathRef.current = pathname; });

  React.useEffect(() => {
    if (isAdmin) return undefined;
    const start = () => { if (initOpenAIPixel() && counted.current !== pathRef.current && oaiPageView()) counted.current = pathRef.current; };
    start();
    window.addEventListener("rr:consent-changed", start);
    return () => window.removeEventListener("rr:consent-changed", start);
  }, [isAdmin]);

  React.useEffect(() => {
    if (isAdmin || counted.current === pathname) return;
    if (oaiPageView()) counted.current = pathname;
  }, [pathname, isAdmin]);

  return null;
}
