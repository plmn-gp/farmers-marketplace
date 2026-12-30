export function GET() {
  return Response.json(
    {
      releaseId: process.env.ATLAS_RELEASE_ID || null,
      commit: process.env.VERCEL_GIT_COMMIT_SHA || null,
      deployment: process.env.VERCEL_URL || null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
