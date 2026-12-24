type Theme = { fills: string[]; noData: string; stroke: string; textOn: (level: number | null) => string };

export const INK = "#25261F";
export const FOREST = "#0C5C00";
export const YELLOW = "#FFD333";

/** More is darker on white. Built around the two greens of agri.bg. */
export const LIGHT: Theme = {
  fills: ["#D3EACD", "#7FC274", "#149700", FOREST],
  noData: "#E9EBEC",
  stroke: "#FFFFFF",
  textOn: (level) => (level !== null && level > 1 ? "#FFFFFF" : INK),
};

/** Keep the scale consistent across both page backgrounds. */
export const DARK: Theme = { ...LIGHT };
export const fillOf = (theme: Theme, level: number | null) => (level === null ? theme.noData : theme.fills[level]);
