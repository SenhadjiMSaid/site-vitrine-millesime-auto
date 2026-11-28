"use client";

import { useState } from "react";
import { Menu, Phone, X } from "lucide-react";
import { GARAGE, NAV_LINKS } from "./data";

export function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-amber-400 shadow-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <a
          href="#accueil"
          className="flex items-center gap-3"
          aria-label={`${GARAGE.name} – Accueil`}
        >
          {/* Emplacement réservé au logo : remplacer cette div par <img src="/logo.png" alt="MILLESIME AUTO" /> */}
          {/* <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border-2 border-dashed border-blue-900/60 bg-white/60 text-[10px] font-semibold uppercase leading-tight text-blue-900">
            Logo
          </div> */}
          <span className="text-xl font-black tracking-tight text-blue-900 sm:text-2xl">
            MILLESIME <span className="text-red-600">AUTO</span>
          </span>
        </a>

        <nav aria-label="Navigation principale" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="rounded-md px-3 py-2 text-sm font-bold text-blue-900 transition-colors hover:bg-blue-900 hover:text-amber-400"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={GARAGE.phoneHref}
            className="hidden items-center gap-2 rounded-md bg-red-600 px-4 py-2.5 text-sm font-bold text-white shadow transition-colors hover:bg-red-700 sm:flex"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            {GARAGE.phone}
          </a>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="rounded-md p-2 text-blue-900 hover:bg-blue-900/10 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="mobile-menu"
          aria-label="Navigation mobile"
          className="border-t border-blue-900/20 bg-amber-400 lg:hidden"
        >
          <ul className="mx-auto flex max-w-7xl flex-col px-4 py-2">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-md px-3 py-3 font-bold text-blue-900 hover:bg-blue-900 hover:text-amber-400"
                >
                  {link.label}
                </a>
              </li>
            ))}
            <li className="pt-2 pb-3">
              <a
                href={GARAGE.phoneHref}
                className="flex items-center justify-center gap-2 rounded-md bg-red-600 px-4 py-3 font-bold text-white"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                {GARAGE.phone}
              </a>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
