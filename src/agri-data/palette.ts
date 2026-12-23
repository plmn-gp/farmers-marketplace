/** Light to dark, built around the two greens of agri.bg. */
export const FILLS = ["#D3EACD", "#7FC274", "#149700", "#0C5C00"];
export const NO_DATA_FILL = "#E9EBEC";

export const fillOf = (level: number | null) => (level === null ? NO_DATA_FILL : FILLS[level]);
