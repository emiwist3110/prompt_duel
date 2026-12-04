# Prompt Duel

Human + AI team duel game. Two players pick an AI, coach it with a prompt, then
the crowd votes on the best answer. Built with Next.js 14, TypeScript and
Tailwind CSS.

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
src/app/                 Routes: home, lobby, duel, results, leaderboard, APIs
src/components/          Shared UI (header, icons, avatars, feedback states)
src/lib/game.ts          Local room store, voting results, leaderboard history
src/lib/ai-models.ts     Model list and prompt starters
src/lib/challenges.ts    Challenge categories and prompts
```

## Next steps

- Swap the local store for Supabase rooms and realtime updates.
- Connect the duel and judge routes to a real AI provider.
- Add authentication and persistent player profiles.
