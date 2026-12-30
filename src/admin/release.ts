import type { Dataset } from "../agri-data/statistics";
export type Release = {
  id: string;
  state: "queued" | "deploying" | "failed" | "live";
  revision: string;
  deployment?: string;
};
export function deploymentResult(
  previousLive: string | null,
  candidate: Release,
  deployedRelease: string | null,
) {
  if (candidate.state !== "deploying")
    throw new Error("Only a deploying release can be completed");
  if (deployedRelease !== candidate.id)
    return {
      live: previousLive,
      candidate: { ...candidate, state: "failed" as const },
    };
  return {
    live: candidate.id,
    candidate: { ...candidate, state: "live" as const },
  };
}
export function exportDataset(dataset: Dataset) {
  return JSON.stringify(dataset, null, 2) + "\n";
}
