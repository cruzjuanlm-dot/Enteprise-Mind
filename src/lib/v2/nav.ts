export type NavItem = {
  href: string;
  label: string;
  /** Optional count badge key looked up from shell counts. */
  countKey?: string;
};

export type NavGroup = {
  id: "work" | "context" | "capture";
  label: string;
  items: NavItem[];
};

/** v2 sidebar IA — exactly three sections. */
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
      { href: "/ontology", label: "Ontology" },
      { href: "/register", label: "Register" },
      { href: "/knowledge-units", label: "Knowledge units" },
    ],
  },
  {
    id: "capture",
    label: "Capture",
    items: [
      { href: "/capture", label: "Capture" },
      { href: "/triage", label: "Triage & conflicts", countKey: "triage" },
      { href: "/sources", label: "Sources" },
      { href: "/change-log", label: "Change log" },
    ],
  },
];

export type Crumb = { label: string; href?: string };

const TITLE_CRUMBS: { match: string; crumbs: Crumb[]; exact?: boolean }[] = [
  { match: "/projects", crumbs: [{ label: "Work" }, { label: "Projects" }] },
  { match: "/tasks", crumbs: [{ label: "Work" }, { label: "Tasks" }] },
  { match: "/ontology", crumbs: [{ label: "Context" }, { label: "Ontology" }] },
  { match: "/register", crumbs: [{ label: "Context" }, { label: "Register" }] },
  { match: "/knowledge-units", crumbs: [{ label: "Context" }, { label: "Knowledge units" }] },
  { match: "/capture", crumbs: [{ label: "Capture" }, { label: "Capture" }] },
  { match: "/triage/reviews", crumbs: [{ label: "Capture" }, { label: "Triage & conflicts" }, { label: "Reviews" }] },
  { match: "/triage", crumbs: [{ label: "Capture" }, { label: "Triage & conflicts" }] },
  { match: "/sources", crumbs: [{ label: "Capture" }, { label: "Sources" }] },
  { match: "/change-log", crumbs: [{ label: "Capture" }, { label: "Change log" }] },
  { match: "/tokens", crumbs: [{ label: "Account" }, { label: "Tokens" }] },
  { match: "/admin", crumbs: [{ label: "Account" }, { label: "Admin" }] },
  { match: "/profile", crumbs: [{ label: "Account" }, { label: "Profile" }] },
  { match: "/search", crumbs: [{ label: "Search" }] },
  { match: "/login", crumbs: [{ label: "Sign in" }] },
  { match: "/overview", crumbs: [{ label: "Overview" }] },
  { match: "/units", crumbs: [{ label: "Context" }, { label: "Unit" }] },
  { match: "/areas", crumbs: [{ label: "Context" }, { label: "Core" }] },
  { match: "/work", crumbs: [{ label: "Work" }, { label: "Project" }] },
  { match: "/departments", crumbs: [{ label: "Context" }, { label: "Departments" }] },
  { match: "/jobs", crumbs: [{ label: "Capture" }, { label: "Jobs" }] },
];

export function crumbsForPath(pathname: string): Crumb[] {
  if (pathname === "/" || pathname === "") {
    return [{ label: "Work" }, { label: "Projects" }];
  }
  const hit = TITLE_CRUMBS.find((entry) =>
    entry.exact ? pathname === entry.match : pathname === entry.match || pathname.startsWith(`${entry.match}/`),
  );
  return hit?.crumbs ?? [{ label: "Flux" }];
}

export function isNavActive(pathname: string, href: string): boolean {
  if (href === "/projects") {
    return pathname === "/" || pathname === "/projects" || pathname.startsWith("/projects/");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function flatNavItems(): NavItem[] {
  return V2_NAV_GROUPS.flatMap((group) => group.items);
}
