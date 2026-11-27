"use client";

import React, { useCallback, useRef, useState } from "react";
import { BentoHeader } from "@/components/BentoHeader";
import { BentoDock } from "@/components/BentoDock";
import { Hero } from "@/components/Hero";
import { TechMarquee } from "@/components/TechMarquee";
import { About } from "@/components/About";
import { Skills } from "@/components/Skills";
import { Experience } from "@/components/Experience";
import { Projects } from "@/components/Projects";
import { ContactSection } from "@/components/ContactSection";
import { ContactModal } from "@/components/ContactModal";
import { ScrollProgress } from "@/components/ui/ScrollProgress";

export default function Home() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const closeModal = useCallback(() => setIsModalOpen(false), []);
  const pressed = useRef<HTMLElement | null>(null);

  const clearPress = () => {
    pressed.current?.removeAttribute("data-pressed");
    pressed.current = null;
  };

  return (
    <main
      className="portfolio-canvas relative min-h-screen w-full text-[#a5a09a]"
      onPointerDown={(event) => {
        if (event.pointerType !== "touch" || !event.isPrimary || !(event.target instanceof Element)) return;
        const control = event.target.closest<HTMLElement>("a[href], button:enabled");
        clearPress();
        pressed.current = control;
        control?.setAttribute("data-pressed", "");
      }}
      onPointerUp={(event) => { if (event.pointerType === "touch" && event.isPrimary) clearPress(); }}
      onPointerCancel={(event) => { if (event.pointerType === "touch" && event.isPrimary) clearPress(); }}
    >
      <ScrollProgress />
      <BentoHeader />

      <Hero />
      <TechMarquee />
      <About />
      <Skills />
      <Experience />
      <Projects />
      <ContactSection onOpenContact={() => setIsModalOpen(true)} />

      <footer className="mx-auto w-full max-w-[1200px] px-5 pb-28 sm:px-8 lg:pb-10">
        <div className="flex flex-col gap-3 border-t border-white/10 py-6 font-mono text-[9px] uppercase tracking-[0.14em] text-[#8c8781] sm:flex-row sm:items-center sm:justify-between">
          <p>© Andika Putra Perdana · Data &amp; AI</p>
          <div className="flex items-center gap-5">
            <p className="hidden sm:block">Built with Next.js</p>
            <a
              href="#overview"
              className="transition-colors hover:text-accent"
            >
              Back to top ↑
            </a>
          </div>
        </div>
      </footer>

      <BentoDock />
      <ContactModal isOpen={isModalOpen} onClose={closeModal} />
    </main>
  );
}
