import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 30;
export const dynamic = "force-dynamic";

interface VoiceBody {
  text?: unknown;
  voiceId?: unknown;
  style?: unknown;
}

const DEFAULT_VOICE = "pNInz6obpgDQGcFmaJgB";

export async function POST(request: Request) {
  let body: VoiceBody;
  try {
    body = (await request.json()) as VoiceBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const text = typeof body.text === "string" ? body.text.trim().slice(0, 520) : "";
  const voiceId =
    typeof body.voiceId === "string" && /^[A-Za-z0-9]{12,40}$/.test(body.voiceId)
      ? body.voiceId
      : DEFAULT_VOICE;
  const style = typeof body.style === "string" ? body.style.slice(0, 24) : "neutral";

  if (!text) {
    return NextResponse.json({ error: "text is required." }, { status: 400 });
  }

  const key = (process.env.ELEVENLABS_API_KEY ?? "").trim();
  if (!key || key.includes("your-elevenlabs")) {
    return new NextResponse(null, { status: 204 });
  }

  const stability = style === "grok" || style === "qwen" ? 0.28 : 0.45;
  const styleStrength = style === "grok" || style === "qwen" ? 0.55 : 0.35;

  try {
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`,
      {
        method: "POST",
        headers: {
          "xi-api-key": key,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text,
          model_id: "eleven_multilingual_v2",
          voice_settings: {
            stability,
            similarity_boost: 0.75,
            style: styleStrength,
            use_speaker_boost: true,
          },
        }),
        signal: AbortSignal.timeout(20_000),
      },
    );

    if (!response.ok) {
      console.warn(`ElevenLabs TTS returned ${response.status}.`);
      return NextResponse.json(
        { error: "Voice provider unavailable.", fallback: "web-speech" },
        { status: 502 },
      );
    }

    const audio = await response.arrayBuffer();
    if (audio.byteLength < 800) {
      return NextResponse.json(
        { error: "Empty voice response.", fallback: "web-speech" },
        { status: 502 },
      );
    }

    return new NextResponse(audio, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
      },
    });
  } catch (cause) {
    console.warn("ElevenLabs TTS request failed.", cause);
    return NextResponse.json(
      { error: "Voice provider request failed.", fallback: "web-speech" },
      { status: 502 },
    );
  }
}
