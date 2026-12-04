import { NextResponse } from "next/server";
import type { ChallengeCategory, DuelResponse } from "@/lib/types";

type Persona = "player" | "rival";

interface Scenario {
  match: string[];
  player: string;
  rival: string;
}

const VOICES: Record<string, string> = {
  "gpt-4o": "Here’s the clean version:",
  "claude-sonnet": "Let me set it up:",
  "gemini-pro": "Bold take:",
  "llama-405b": "Okay, hear me out:",
};

const SCENARIOS: Record<ChallengeCategory, Scenario[]> = {
  "roast-battle": [
    {
      match: ["2%", "charges his phone"],
      player:
        "You charge your phone at 2% like optimism is a charging cable. One bar left and you’re still convinced the night is young — that’s not confidence, that’s a hostage situation with your battery.",
      rival:
        "Your phone hits 2% and suddenly you’re a risk manager. You’ve been ‘about to charge’ since lunch. At this point the red battery is your only committed relationship.",
    },
    {
      match: ["on my way"],
      player:
        "You say ‘I’m on my way’ while still horizontal, scrolling. Your ETA is fiction and your blanket is the only thing you’ve committed to. At least be honest: ‘I’m thinking about it.’",
      rival:
        "You’ve turned ‘I’m on my way’ into a bedtime story. The only thing leaving your room is a text. Your shoes haven’t even met each other yet.",
    },
    {
      match: ["long message", "just \"k\""],
      player:
        "You answer a three-paragraph message with ‘k’ and call it communication. That’s not mysterious, that’s a customer service chatbot with the wifi off.",
      rival:
        "A whole essay, and you reply ‘k’ like punctuation is a subscription you haven’t renewed. The chat didn’t need a reply; it needed a witness.",
    },
    {
      match: ["cooler"],
      player:
        "You showed up to the party with an empty cooler and a full story about traffic. The only thing you brought was audacity.",
      rival:
        "The cooler was empty, but the confidence was catering-sized. Next time just bring ice and an apology.",
    },
    {
      match: ["production"],
      player:
        "You test in production because staging feels like commitment. Somewhere, a rollback is warming up your chair.",
      rival:
        "You push to production on a Friday and call it ‘moving fast.’ The on-call engineer calls it ‘finding out.’",
    },
  ],
  "business-pitch": [
    {
      match: ["zobo"],
      player:
        "Cold zobo, zero nostalgia tax. One sip and the zobo sceptics become repeat customers before the ice even melts.",
      rival:
        "This isn’t your auntie’s zobo. It’s cold, canned and confident — one sip turns ‘I don’t do zobo’ into ‘where’s the second one?’",
    },
    {
      match: ["power bank", "danfo"],
      player:
        "Your power bank dies by 9am. Rent one at the bus stop, charge through the ride, drop it at the next stop. Convenience, by the metre.",
      rival:
        "Danfo life doesn’t wait for a charger. Grab a power bank at the park, ride fully charged, return it at your stop. One less dead phone, one less dead plan.",
    },
    {
      match: ["umbrella", "harmattan"],
      player:
        "Harmattan isn’t weather, it’s an ambush. This umbrella is shade, status and survival in one click.",
      rival:
        "The sun is doing press-ups on your face. This umbrella gives you shade, swagger and a reason to keep walking. Buy the shade.",
    },
    {
      match: ["jollof", "banker"],
      player:
        "Jollof on a schedule: one hot bowl, every workday, no queue and no sad desk lunch. The busy banker’s new meeting blocker.",
      rival:
        "You don’t have time to queue for jollof, so the jollof comes to you. Hot, on time and better than the meeting you’re escaping.",
    },
    {
      match: ["parking", "investor"],
      player:
        "Lagos parking is a contact sport. This app finds the space, holds it and routes you in before the next driver even blinks.",
      rival:
        "The parking app doesn’t just find a space; it claims it while you’re still three streets away. Lagos parking, solved before the chorus.",
    },
  ],
  storytelling: [
    {
      match: ["traffic"],
      player:
        "The rain hit Third Mainland Bridge like it had a personal grudge. By 6pm our bus had moved nine metres — then a passenger opened a cooler of jollof and the entire bus forgot we were stuck.",
      rival:
        "Third Mainland was a car park with a sea view. Then someone’s jollof opened, and for ten glorious minutes nobody cared that we hadn’t moved.",
    },
    {
      match: ["nepa", "light stayed on"],
      player:
        "For seven days, NEPA kept the lights on. By day three we were suspicious. By day six we were holding a family meeting about it. On day seven, darkness returned and the street cheered — at least the world made sense again.",
      rival:
        "NEPA gave us a whole week of light. We started charging everything, including our hopes. Then day seven came, the bulb blinked twice and the whole street said, ‘Welcome back.’",
    },
    {
      match: ["soup"],
      player:
        "The pot of soup vanished at 2am. No footprints, no witnesses, just a spoon still warm and my brother asleep with pepper on his shirt. He never did learn to lie quietly.",
      rival:
        "At 2am the soup pot was full. At 2:05 it was a crime scene. My brother snored with pepper on his collar and a story that collapsed under one question.",
    },
    {
      match: ["keke"],
      player:
        "The keke driver took a shortcut nobody recognised. Just as I reached for my phone, he swerved, chased off two bike thieves and dropped me home before the meter could blink. Lagos heroes rarely wear capes.",
      rival:
        "The keke route looked illegal until the driver saved my bag from two bikes and still got me home early. He fixed his mirror, shrugged, and asked for exact change.",
    },
    {
      match: ["first day", "new job"],
      player:
        "First day at the new job: wrong floor, wrong coffee, wrong meeting. I introduced myself to the CEO as the intern. She handed me a badge and said, ‘You start Monday.’ It was Tuesday.",
      rival:
        "I walked into the wrong meeting, introduced myself to the CEO as the new intern, and she smiled. ‘You’re the new manager,’ she said. I have never opened a laptop more slowly.",
    },
  ],
  "coding-fix": [
    {
      match: ["nan", "undefined"],
      player:
        "`undefined + 5` becomes `NaN` because arithmetic forces `undefined` into a number, and NaN poisons the result. Guard the value first: `const total = (value ?? 0) + 5;`",
      rival:
        "Arithmetic coerces `undefined` to `NaN`, so `undefined + 5` can never produce a number. Validate before adding: `const total = (value ?? 0) + 5;`",
    },
    {
      match: ["0.1", "0.2"],
      player:
        "0.1 and 0.2 can’t be stored exactly in binary floating point, so their sum is 0.30000000000000004. Compare with a tolerance: `Math.abs(a - b) < Number.EPSILON`.",
      rival:
        "Binary floats round both decimals, which is why `0.1 + 0.2` lands on 0.30000000000000004. Compare within a threshold instead of using `===`.",
    },
    {
      match: ["settimeout", "var i"],
      player:
        "`var` shares one loop binding, so every callback reads `i` after the loop has finished. Use `let` instead: `for (let i = 0; i < 3; i++) setTimeout(() => console.log(i));`",
      rival:
        "The callbacks fire after the loop, and `var` gives them all the same final `i`. Switch to block scope: `for (let i = 0; i < 3; i++) setTimeout(() => console.log(i));`",
    },
    {
      match: ["sort"],
      player:
        "`.sort()` compares strings by default, so `10` lands before `1`. Pass a numeric comparator: `[10, 1, 5].sort((a, b) => a - b)`.",
      rival:
        "No comparator means string sorting: `1`, `10`, `5`. Force numeric order with `[10, 1, 5].sort((a, b) => a - b)`.",
    },
    {
      match: ["parseint"],
      player:
        "`map` passes the index as the second argument, and `parseInt` treats that index as the radix. Wrap the call: `[\"1\", \"2\", \"3\"].map((n) => parseInt(n, 10))`.",
      rival:
        "The second `map` argument becomes `parseInt`’s radix, so `parseInt(\"2\", 1)` returns NaN. Pass the radix yourself: `.map((n) => parseInt(n, 10))`.",
    },
  ],
  persuasion: [
    {
      match: ["ps5"],
      player:
        "Mum, a PS5 is not a toy, it’s a family bonding device with a graphics card. I’ll do the dishes for a month and let you win at FIFA once. Deal?",
      rival:
        "A PS5 is cheaper than a cinema trip per hour and comes with a controller for family game night. I’ll handle the chores; you handle the victory lap.",
    },
    {
      match: ["remote", "friday"],
      player:
        "Three lines: Friday remote work saves two hours of traffic, keeps the team online for the same eight hours, and I’ll send the report by noon. Everyone wins, especially the deadline.",
      rival:
        "Give me Friday at home and you get the report before lunch. No commute, no distraction, no ‘the traffic cut my day in half.’",
    },
    {
      match: ["landlord", "rent"],
      player:
        "Landlord, you raise the rent, I move, and you spend three months finding someone who pays on time. Keep it fair, keep it full, keep the peace.",
      rival:
        "A small increase now risks an empty flat later. I pay early, keep the place clean and stay long. That’s worth more than a quick raise.",
    },
    {
      match: ["jog", "5am"],
      player:
        "One jog at 5am and your whole day gets a head start. I’ll bring the playlist; you bring the shoes. We’ll be unbearable by week two.",
      rival:
        "Five minutes outside at 5am and you own the day before it owns you. I’ll come to your door. You just bring shoes.",
    },
    {
      match: ["bill", "group chat"],
      player:
        "We split the bill equally, because arguing over who had the small coke costs more than the coke. One transfer each, peace preserved, table unlocked.",
      rival:
        "Equal split, same energy. Nobody fights over the small coke, nobody does mental math at the table. One transfer and we keep the friendship.",
    },
  ],
};

const FALLBACKS: Record<ChallengeCategory, Record<Persona, string>> = {
  "roast-battle": {
    player:
      "You bring the energy of a group project where everyone else already graduated. The confidence is loud; the follow-through is on silent.",
    rival:
      "You’re the human version of a loading screen that never reaches 100%. Somehow you’ve made ‘almost there’ a lifestyle.",
  },
  "business-pitch": {
    player:
      "One sharp hook, one benefit people can feel today, one close they can act on. Sell the outcome, not the feature list.",
    rival:
      "Lead with the pain, name the price of waiting, then make the first step embarrassingly easy. People buy momentum, not slides.",
  },
  storytelling: {
    player:
      "Rita found the lost key under a plate of rice and realised the door had never been locked. She had spent the whole week guarding a lie.",
    rival:
      "The generator coughed once and the whole street went quiet. In that silence, my brother confessed to the missing soup.",
  },
  "coding-fix": {
    player:
      "Reproduce the bug with the smallest possible input, fix the root cause and add a regression test. Guessing faster is still guessing.",
    rival:
      "Read the error, isolate the failing input, then change one thing at a time. The fastest fix is the one you can prove.",
  },
  persuasion: {
    player:
      "Give them one clear reason to care, one reason to trust you and one easy next step. Pressure closes tabs; clarity closes deals.",
    rival:
      "Acknowledge their side first, then show the cost of staying put and the smallest useful move forward. Make yes feel like their idea.",
  },
};

function detectCategory(challenge: string): ChallengeCategory {
  const text = challenge.toLowerCase();

  if (text.includes("roast")) return "roast-battle";
  if (
    text.includes("investor") ||
    text.includes("pitch") ||
    text.includes("sell") ||
    text.includes("subscription") ||
    text.includes("service") ||
    text.includes("umbrella") ||
    text.includes("parking")
  ) {
    return "business-pitch";
  }
  if (
    text.includes("story") ||
    text.includes("describe") ||
    text.includes("thriller") ||
    text.includes("write a") ||
    text.includes("tell")
  ) {
    return "storytelling";
  }
  if (
    text.includes("javascript") ||
    text.includes("code") ||
    text.includes("nan") ||
    text.includes("sort") ||
    text.includes("parseint") ||
    text.includes("settimeout") ||
    text.includes("fix")
  ) {
    return "coding-fix";
  }

  return "persuasion";
}

function mockReply(
  challenge: string,
  aiModel: string,
  persona: Persona,
): string {
  const category = detectCategory(challenge);
  const voice = VOICES[aiModel] ?? "Here’s my shot:";
  const lower = challenge.toLowerCase();

  const scenario = SCENARIOS[category].find((entry) =>
    entry.match.some((token) => lower.includes(token)),
  );

  const body = scenario
    ? scenario[persona]
    : FALLBACKS[category][persona];

  return `${voice} ${body}`;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const fields = [body?.prompt, body?.aiModel, body?.challenge];

  if (!fields.every((value) => typeof value === "string" && value.trim() !== "")) {
    return NextResponse.json(
      { error: "prompt, aiModel and challenge are required strings" },
      { status: 400 },
    );
  }

  const persona: Persona = body?.persona === "rival" ? "rival" : "player";

  // Mock latency so the "AI is thinking" state feels real during the demo.
  await new Promise((resolve) => setTimeout(resolve, 600 + Math.random() * 700));

  return NextResponse.json<DuelResponse>({
    reply: mockReply(body.challenge, body.aiModel, persona),
  });
}
