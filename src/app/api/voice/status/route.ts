import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const key = (process.env.ELEVENLABS_API_KEY ?? "").trim();
  return NextResponse.json(
    {
      available: Boolean(key && !key.includes("your-elevenlabs")),
      engine: key ? "elevenlabs" : "web-speech",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
