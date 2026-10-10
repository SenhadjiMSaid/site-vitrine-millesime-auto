import { GARAGE, NAV_LINKS } from "./data";

export function Footer() {
  return (
    <footer className="bg-blue-950 py-10 text-blue-100">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div>
          <p className="text-xl font-black text-white">
            MILLESIME <span className="text-amber-400">AUTO</span>
          </p>
          <p className="mt-1 text-sm">
            {GARAGE.address}, {GARAGE.city} · {GARAGE.phone}
          </p>
        </div>
        <nav aria-label="Navigation pied de page">
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="hover:text-amber-400">{link.label}</a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <p className="mx-auto mt-8 max-w-7xl px-4 text-xs text-blue-300 sm:px-6 lg:px-8">
        {`© ${new Date().getFullYear()} ${GARAGE.name}. Tous droits réservés.`}
      </p>
    </footer>
  );
}
