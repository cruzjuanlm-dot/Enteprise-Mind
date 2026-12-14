export type NavItem = {
  href: string;
  label: string;
  /** Optional count badge key looked up from shell counts. */
  countKey?: string;
  /** Nested sidebar children (Triage → Candidates / Reviews / Resolved). */
  children?: NavItem[];
};

export type NavGroup = {
  id: "work" | "context" | "history";
  label: string;
  items: NavItem[];
};

/** Top-of-sidebar items rendered above the Work / Context / History groups. */
export const V2_NAV_TOP: NavItem[] = [
  {
    href: "/triage",
    label: "Triage",
    countKey: "triage",
    children: [
      { href: "/triage", label: "Candidates", countKey: "candidates" },
      { href: "/triage/reviews", label: "Reviews", countKey: "reviews" },
      { href: "/triage?tab=resolved", label: "Resolved", countKey: "resolved" },
    ],
  },
  { href: "/capture", label: "Capture" },
];

/** v4 sidebar IA — Work / Context / History groups under Triage + Capture. */
export const V2_NAV_GROUPS: NavGroup[] = [
  {
    id: "work",
    label: "Work",
    items: [
      { href: "/projects", label: "Projects" },
      { href: "/tasks", label: "Tasks", countKey: "tasks" },
    ],
  },
  {
    id: "context",
    label: "Context",
    items: [
      { href: "/knowledge-units", label: "Knowledge units" },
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
  { match: "/tasks", crumbs: [{ label: "Work", href: "/projects" }, { label: "Tasks" }] },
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

  if (target.pathname === "/triage" && /(?:^|[?&])tab=resolved(?:&|$)/.test(target.search)) {
    return pathname === "/triage" && /(?:^|[?&])tab=resolved(?:&|$)/.test(currentSearch);
  }

  if (target.pathname === "/triage" && !target.search) {
    // Candidates: /triage without resolved tab; do not steal /triage/reviews.
    if (pathname.startsWith("/triage/")) return false;
    if (pathname !== "/triage") return false;
    return !/(?:^|[?&])tab=resolved(?:&|$)/.test(currentSearch);
  }

  if (target.pathname === "/triage/reviews") {
    return pathname === "/triage/reviews" || pathname.startsWith("/triage/reviews/");
  }

  return pathname === target.pathname || pathname.startsWith(`${target.pathname}/`);
}

/** Parent Triage row is active for any triage path. */
export function isTriageSectionActive(pathname: string): boolean {
  return pathname === "/triage" || pathname.startsWith("/triage/");
}

export function flatNavItems(): NavItem[] {
  const nested = V2_NAV_TOP.flatMap((item) => (item.children?.length ? [item, ...item.children] : [item]));
  return [...nested, ...V2_NAV_GROUPS.flatMap((group) => group.items), V2_NAV_SETTINGS];
}
