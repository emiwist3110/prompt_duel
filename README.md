# Prompt Duel

Human + AI team duel game. Two players pick an AI, coach it with a prompt, then
the crowd votes on the best answer. Built with Next.js 14, TypeScript and
Tailwind CSS.

Two ways to play: the original **Prompt Duel** (stakes, judging, leaderboards)
and **Stick Fight**, a prompt-forged stick-fighter arcade mode.

## Run it

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. The playable demo works without API keys or a
Supabase project.

## Play

1. Enter a duel name on the home screen.
2. **Create Duel** to open a lobby, then summon a demo rival (or share the room
   code and open a second tab to join as Team Blue — use a different duel name
   in that tab).
3. Pick a category, choose your AI model and start the duel.
4. Write your prompt and run your AI. Against a demo rival both AIs run at once;
   against another player, each side sends their own answer.
5. Send the answers to the crowd, cast your vote and watch the reveal.
6. Check the leaderboard — finished duels are added automatically.

The room code fallback also works: joining an unused 6-digit code creates a demo
room against an AI rival.

## Stick Fight

Open **Stick Fight** from the home screen or go to `/duel/stick-fight`.

1. Describe a fighter ("Ninja with fire sword") and forge it. The local
   generator picks an element, weapon, stats, special move and colour.
2. Re-roll until the vibe is right, then pick one of six AI opponents: Grok,
   Claude, Meta AI, ChatGPT, DeepSeek or Qwen.
3. Watch the VS intro, then tap through three pre-fight dialogue exchanges.
   Opponents speak with per-model Web Speech voices and on-screen subtitles.
   Voice can be muted from the header or the dialogue bar; SKIP is always
   available.
4. Each round, write a battle prompt. A clearer, more tactical prompt beats the
   AI's prompt, then the Phaser 3 arena choreographs a real exchange: combos,
   blocks, perfect blocks, uppercuts, hit-stop, screen shake, damage numbers,
   element bursts and a slow-motion K.O.
5. Best of three wins, with a 60-second round clock and draining health bars.
   A 2-0 sweep or a special finish triggers a FATALITY finisher. Rematch, change
   opponent or forge a new fighter.

Everything is simulated locally: fighter generation, opponent dialogue,
scoring, announcer and sound effects. No network calls and no API keys are
needed. The arena uses Phaser 3 Arcade Physics, Howler.js plays synthesized
punch/kick/block/K.O./crowd SFX, and the browser SpeechSynthesis API provides
the default pre-fight voices.

### Optional realistic voices

Set `ELEVENLABS_API_KEY` in `.env.local` (server-only) to upgrade pre-fight
speech from the browser voice to ElevenLabs. The client checks
`/api/voice/status` and automatically falls back to Web Speech if the key is
missing or the provider is unavailable. Voice settings and the last fighter
are stored in `localStorage`.

### Future live AI

`.env.example` includes server-only placeholders for `OPENAI_KEY`,
`ANTHROPIC_KEY`, `XAI_KEY`, `DEEPSEEK_KEY`, `QWEN_KEY` and
`ELEVENLABS_API_KEY`. The model keys are intentionally unused in this build.
When wiring real models, call providers from a server route and keep the
response shapes in `src/lib/stick-fight/data.ts`.

## PWA

The app ships an installable web manifest at `/manifest.webmanifest`, generated
PNG icons in `public/icons`, and a production-only service worker (`public/sw.js`)
registered by `src/components/PwaRegister.tsx`. Install it from your phone
browser's "Add to Home Screen" action. Dev mode never registers the service
worker, so hot reload is unaffected.

Regenerate icons with:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/generate-icons.ps1
```

## Demo architecture

- All rooms, votes, usernames and results live in `localStorage`, so this is a
  fully client-side demo. Data stays on the browser/device.
- The active duel name is also kept per tab in `sessionStorage`, so two tabs can
  play as different people without overwriting each other's identity.
- Room updates are broadcast across tabs on the same browser through storage
  events, so two tabs can play a live local duel.
- `/api/duel` and `/api/judge` return simulated AI responses with realistic
  latency. They are not connected to a model provider yet.
- The planned Supabase schema is still documented in `src/lib/supabase.ts`. The
  app does not use Supabase yet.

## Structure

```
src/app/                 Routes: home, lobby, duel, stick fight, results, leaderboard, APIs
src/app/duel/stick-fight Stick Fight flow (creator, opponent, VS, dialogue, arena, result)
src/components/          Shared UI (header, icons, avatars, feedback states)
src/components/stick-fight/  Stick Fight screens, previews, Phaser arena and voices
src/lib/stick-fight/     Fighter generator, AI opponents, scoring, drawing, audio
src/lib/game.ts          Local room store, voting results, leaderboard history
src/lib/ai-models.ts     Model list and prompt starters
src/lib/challenges.ts    Challenge categories and prompts
public/manifest.webmanifest  PWA manifest
public/sw.js             Production-only service worker
```

## Next steps

- Swap the local store for Supabase rooms and realtime updates.
- Connect the duel and judge routes to a real AI provider.
- Add authentication and persistent player profiles.
