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

/** More is lighter on dark green, so the leading regions still stand out. */
export const DARK: Theme = {
  fills: ["#26701B", "#3A862D", "#8CCB7F", "#C9EBC1"],
  noData: "#4D6B47",
  stroke: FOREST,
  textOn: (level) => (level !== null && level > 1 ? INK : "#FFFFFF"),
};

export const fillOf = (theme: Theme, level: number | null) => (level === null ? theme.noData : theme.fills[level]);
