export type NavItem = {
  href: string;
  label: string;
  /** Optional count badge key looked up from shell counts. */
  countKey?: string;
  /** Nested sidebar children (e.g. Knowledge units → Triage). */
  children?: NavItem[];
};

export type NavGroup = {
  id: "work" | "context" | "history";
  label: string;
  items: NavItem[];
};

/**
 * Mid-rail item rendered between Work and Context so Work stays at the top
 * of the left rail (Projects + My Tasks first).
 */
export const V2_NAV_TOP: NavItem[] = [{ href: "/capture", label: "Capture" }];

/** v4 sidebar IA — Work first, then Capture, then Context / History. */
export const V2_NAV_GROUPS: NavGroup[] = [
  {
    id: "work",
    label: "Work",
    items: [
      { href: "/projects", label: "Projects" },
      { href: "/tasks", label: "My Tasks", countKey: "tasks" },
    ],
  },
  {
    id: "context",
    label: "Context",
    items: [
      {
        href: "/knowledge-units",
        label: "Knowledge units",
        children: [{ href: "/triage", label: "Triage", countKey: "triage" }],
      },
      { href: "/ontology", label: "Ontology" },
      { href: "/register", label: "Register" },
    ],
  },
  {
    id: "history",
    label: "History",
    items: [
      { href: "/sources", label: "Sources" },
      { href: "/change-log", label: "Change log" },
    ],
  },
];

export const V2_NAV_SETTINGS: NavItem = { href: "/settings", label: "Settings" };

/** Phone bottom bar — Triage, Projects, Units, Search, Capture. */
export const V2_BOTTOM_BAR: NavItem[] = [
  { href: "/triage", label: "Triage" },
  { href: "/projects", label: "Projects" },
  { href: "/knowledge-units", label: "Units" },
  { href: "/search", label: "Search" },
  { href: "/capture", label: "Capture" },
];

export type Crumb = { label: string; href?: string };

const TITLE_CRUMBS: { match: string; crumbs: Crumb[]; exact?: boolean }[] = [
  { match: "/projects", crumbs: [{ label: "Work", href: "/projects" }, { label: "Projects" }] },
  { match: "/tasks", crumbs: [{ label: "Work", href: "/projects" }, { label: "My Tasks" }] },
  { match: "/ontology", crumbs: [{ label: "Context", href: "/knowledge-units" }, { label: "Ontology" }] },
  { match: "/register", crumbs: [{ label: "Context", href: "/knowledge-units" }, { label: "Register" }] },
  { match: "/knowledge-units", crumbs: [{ label: "Context", href: "/knowledge-units" }, { label: "Knowledge units" }] },
  { match: "/capture", crumbs: [{ label: "Capture" }] },
  { match: "/triage/reviews", crumbs: [{ label: "Triage", href: "/triage" }, { label: "Reviews" }] },
  { match: "/triage", crumbs: [{ label: "Triage" }] },
  { match: "/sources", crumbs: [{ label: "History", href: "/sources" }, { label: "Sources" }] },
  { match: "/change-log", crumbs: [{ label: "History", href: "/sources" }, { label: "Change log" }] },
  { match: "/settings", crumbs: [{ label: "Settings" }] },
  { match: "/tokens", crumbs: [{ label: "Account" }, { label: "Tokens" }] },
  { match: "/admin", crumbs: [{ label: "Account" }, { label: "Admin" }] },
  { match: "/profile", crumbs: [{ label: "Account" }, { label: "Profile" }] },
  { match: "/search", crumbs: [{ label: "Search" }] },
  { match: "/login", crumbs: [{ label: "Sign in" }] },
  { match: "/overview", crumbs: [{ label: "Overview" }] },
  { match: "/units", crumbs: [{ label: "Context", href: "/knowledge-units" }, { label: "Unit" }] },
  { match: "/areas", crumbs: [{ label: "Context", href: "/knowledge-units" }, { label: "Core" }] },
  { match: "/work", crumbs: [{ label: "Work", href: "/projects" }, { label: "Project" }] },
  { match: "/departments", crumbs: [{ label: "Context", href: "/knowledge-units" }, { label: "Departments" }] },
  { match: "/jobs", crumbs: [{ label: "Capture", href: "/capture" }, { label: "Jobs" }] },
];

export function crumbsForPath(pathname: string, search = ""): Crumb[] {
  if (pathname === "/" || pathname === "") {
    return [{ label: "Work", href: "/projects" }, { label: "Projects" }];
  }
  if (pathname === "/triage" && /(?:^|[?&])tab=resolved(?:&|$)/.test(search)) {
    return [{ label: "Triage", href: "/triage" }, { label: "Resolved" }];
  }
  const hit = TITLE_CRUMBS.find((entry) =>
    entry.exact ? pathname === entry.match : pathname === entry.match || pathname.startsWith(`${entry.match}/`),
  );
  return hit?.crumbs ?? [{ label: "Flux" }];
}

/** Split href into pathname + search for active matching. */
export function splitNavHref(href: string): { pathname: string; search: string } {
  const q = href.indexOf("?");
  if (q === -1) return { pathname: href, search: "" };
  return { pathname: href.slice(0, q), search: href.slice(q) };
}

export function isNavActive(pathname: string, href: string, search = ""): boolean {
  const target = splitNavHref(href);
  const currentSearch = search.startsWith("?") ? search : search ? `?${search}` : "";

  if (target.pathname === "/projects") {
    return pathname === "/" || pathname === "/projects" || pathname.startsWith("/projects/");
  }

  // Triage (under Knowledge units): highlight for any /triage* route.
  // Candidates / Reviews / Resolved stay reachable via Triage page tabs.
  if (target.pathname === "/triage" && !target.search) {
    return pathname === "/triage" || pathname.startsWith("/triage/");
  }

  if (target.pathname === "/triage" && /(?:^|[?&])tab=resolved(?:&|$)/.test(target.search)) {
    return pathname === "/triage" && /(?:^|[?&])tab=resolved(?:&|$)/.test(currentSearch);
  }

  if (target.pathname === "/triage/reviews") {
    return pathname === "/triage/reviews" || pathname.startsWith("/triage/reviews/");
  }

  // Knowledge units parent should not steal Triage routes.
  if (target.pathname === "/knowledge-units") {
    if (pathname === "/triage" || pathname.startsWith("/triage/")) return false;
    return pathname === "/knowledge-units" || pathname.startsWith("/knowledge-units/");
  }

  return pathname === target.pathname || pathname.startsWith(`${target.pathname}/`);
}

/** Parent Triage row is active for any triage path (legacy helper; Triage is now a KU child). */
export function isTriageSectionActive(pathname: string): boolean {
  return pathname === "/triage" || pathname.startsWith("/triage/");
}

function flattenItem(item: NavItem): NavItem[] {
  return item.children?.length ? [item, ...item.children.flatMap(flattenItem)] : [item];
}

export function flatNavItems(): NavItem[] {
  const fromTop = V2_NAV_TOP.flatMap(flattenItem);
  const fromGroups = V2_NAV_GROUPS.flatMap((group) => group.items.flatMap(flattenItem));
  return [...fromTop, ...fromGroups, V2_NAV_SETTINGS];
}
