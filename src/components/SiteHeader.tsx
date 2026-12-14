"use client";

// The top bar on every page, including the map home page.
// Fixed height (h-14) so the home page can size the map exactly to the
// space below it. On narrow screens the links scroll sideways inside the bar
// instead of wrapping to a second row.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { STATUS_HEX } from "@/lib/display";

const LINKS = [
  { href: "/", label: "Sites" },
  { href: "/countries", label: "Countries" },
  { href: "/casebook", label: "Casebook" },
  { href: "/dpi", label: "Digital Preservation" },
  { href: "/methodology", label: "Methodology" },
  { href: "/about", label: "About" },
];

export default function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-[2000] h-14 bg-[#0f302d] text-white">
      <div className="mx-auto flex h-full max-w-6xl items-center gap-5 px-4 sm:px-6">
        <Link
          href="/"
          className="shrink-0 font-serif text-2xl font-semibold tracking-tight text-white"
          aria-label="Standing, home"
        >
          Standing
        </Link>
        <nav
          aria-label="Main"
          className="-mr-4 flex min-w-0 flex-1 items-center gap-1 overflow-x-auto pr-4 text-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {LINKS.map(({ href, label }) => {
            const current =
              href === "/"
                ? pathname === "/" || pathname.startsWith("/sites/")
                : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                aria-current={current ? "page" : undefined}
                className={`shrink-0 rounded-md px-3 py-2 transition-colors ${
                  current
                    ? "bg-white font-medium text-[#0f302d]"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
      {/* The four status colours as a signature stripe. */}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 flex h-[3px]">
        {(Object.keys(STATUS_HEX) as (keyof typeof STATUS_HEX)[]).map((k) => (
          <div key={k} className="flex-1" style={{ background: STATUS_HEX[k] }} />
        ))}
      </div>
    </header>
  );
}
