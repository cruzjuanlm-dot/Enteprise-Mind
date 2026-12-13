export type TreeNode = {
  name: string;
  href?: string;
  current?: boolean;
  children?: TreeNode[];
};

export const exampleTree: TreeNode[] = [
  {
    name: "_control/",
    children: [
      { name: "RUN_STATE.md" },
      { name: "triage.md" },
      { name: "change-logs/" },
      { name: "id-migrations/" },
      { name: "ledgers/" },
    ],
  },
  {
    name: "ontology/",
    children: [{ name: "entities/" }, { name: "schemas/" }, { name: "seed/" }],
  },
  {
    name: "core/",
    children: [
      {
        name: "value-flow/",
        children: [
          { name: "market/" },
          { name: "acquire/" },
          { name: "deliver/" },
          { name: "retain/" },
        ],
      },
      { name: "enable/" },
      { name: "govern/" },
    ],
  },
  {
    name: "projects/",
    children: [
      { name: "_template/" },
      {
        name: "kilnwatch/",
        children: [
          {
            name: "units/",
            children: [
              { name: "kilnwatch-handoff-BR-01.md" },
              { name: "kilnwatch-seed-ARC-01.md" },
              {
                name: "kilnwatch-seed-DEC-01.md",
                href: "#unit",
                current: true,
              },
              { name: "kilnwatch-seed-DS-01.md" },
              { name: "kilnwatch-seed-WF-01.md" },
            ],
          },
        ],
      },
    ],
  },
  {
    name: "comps/",
    children: [{ name: "kilnwatch-story/", children: [{ name: "COMP.md" }] }],
  },
];
