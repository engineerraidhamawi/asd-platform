// Keep historical synthetic results in storage, outside the review workflow.
export function GET() { return Response.json([]) }
export function POST() { return Response.json({error:'Clinical scoring disabled'}, {status:410}) }
