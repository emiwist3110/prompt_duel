"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { DEFAULT_MODEL_ID } from "@/lib/ai-models";
import {
  createRoom,
  getUsername,
  joinRoom,
  saveUsername,
} from "@/lib/game";
import { button } from "@/components/styles";

export default function HomeActions() {
  const router = useRouter();
  const [joinOpen, setJoinOpen] = useState(false);
  const [code, setCode] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setUsername(getUsername());
  }, []);

  const nameReady = username.trim().length >= 2;
  const canJoin = code.length === 6 && nameReady;

  function rememberName() {
    if (nameReady) saveUsername(username);
  }

  function createDuel() {
    if (!nameReady) {
      setError("Pick a duel name first — at least 2 characters.");
      return;
    }

    try {
      setError("");
      const room = createRoom({
        username,
        aiModel: DEFAULT_MODEL_ID,
      });
      router.push(`/lobby/${room.code}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create the room.");
    }
  }

  function joinDuel(event: FormEvent) {
    event.preventDefault();
    if (!canJoin) return;

    try {
      setError("");
      const room = joinRoom({
        code,
        username,
        aiModel: DEFAULT_MODEL_ID,
      });
      router.push(`/lobby/${room.code}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not join that room.");
    }
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm font-semibold text-white/70">
        Your duel name
        <input
          autoComplete="nickname"
          placeholder="e.g. Ada"
          maxLength={20}
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          onBlur={rememberName}
          className="field"
        />
      </label>

      <div className="flex w-full flex-col gap-3">
        <button
          type="button"
          onClick={createDuel}
          disabled={!nameReady}
          className={`${button} bg-team1 text-black`}
        >
          Create Duel
        </button>
        <button
          type="button"
          onClick={() => setJoinOpen((open) => !open)}
          aria-expanded={joinOpen}
          aria-controls="join-form"
          className={`${button} bg-team2 text-white`}
        >
          Join Duel
        </button>
      </div>

      {joinOpen && (
        <form
          id="join-form"
          onSubmit={joinDuel}
          className="flex flex-col gap-3 rounded-2xl bg-card p-4"
        >
          <label className="flex flex-col gap-1.5 text-sm font-semibold text-white/70">
            Enter 6-digit Code
            <input
              autoFocus
              inputMode="numeric"
              autoComplete="off"
              placeholder="000000"
              value={code}
              onChange={(event) =>
                setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
              }
              className="field text-center font-mono text-2xl tracking-[0.4em]"
            />
          </label>
          <button
            type="submit"
            disabled={!canJoin}
            className={`${button} bg-white text-black`}
          >
            Enter Lobby
          </button>
          <p className="text-center text-[11px] leading-relaxed text-white/30">
            No live room on this device? An unused code seats you against a demo
            rival so you can still play the full duel.
          </p>
        </form>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          {error}
        </p>
      )}
    </div>
  );
}
