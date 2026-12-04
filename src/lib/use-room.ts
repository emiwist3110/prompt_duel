"use client";

import { useEffect, useState } from "react";
import {
  getRoom,
  ROOM_EVENT,
  roomStorageKey,
  type GameRoom,
} from "@/lib/game";

export function useRoom(code: string): {
  room: GameRoom | null | undefined;
  loading: boolean;
} {
  const [room, setRoom] = useState<GameRoom | null | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const reload = () => {
      if (!active) return;
      setRoom(getRoom(code));
      setLoading(false);
    };

    setLoading(true);
    reload();

    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === roomStorageKey(code)) {
        reload();
      }
    };

    const onLocalUpdate = (event: Event) => {
      const detail = (event as CustomEvent<{ code?: string }>).detail;
      if (!detail?.code || detail.code === code) reload();
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener(ROOM_EVENT, onLocalUpdate);

    return () => {
      active = false;
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(ROOM_EVENT, onLocalUpdate);
    };
  }, [code]);

  return { room, loading };
}
