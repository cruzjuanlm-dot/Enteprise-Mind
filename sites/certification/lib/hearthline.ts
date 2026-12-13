import hearthlineFile from "../content/hearthline.json";

export type ReadinessAxis = {
  axis: string;
  score: number;
};

export type HearthlineReport = {
  organization: string;
  department: string;
  project: string;
  projectId: string;
  asOf: string;
  sessionsHeld: number;
  assetRegisterRows: number;
  debtRegisterRows: number;
  certifiedPeople: number;
  velocityDays: number;
  readiness: ReadinessAxis[];
  notes: {
    assets: string;
    debt: string;
    certified: string;
    velocity: string;
    sessions: string;
  };
};

export function getHearthlineReport(): HearthlineReport {
  return hearthlineFile as HearthlineReport;
}

// Path of the unit inside the knowledge repository. This site vendors a copy and tests it against tests/fixtures/knowledge.
export const UNIT_SOURCE_PATH = "projects/kilnwatch/units/kilnwatch-seed-DEC-01.md";
