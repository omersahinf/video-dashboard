"use client";

import { useEffect, useRef } from "react";

export default function Waveform({
  url,
  pxPerSec,
  height = 44,
  onSeek,
}: {
  url: string;
  pxPerSec: number;
  height?: number;
  onSeek?: (t: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const wsRef = useRef<any>(null);

  useEffect(() => {
    let destroyed = false;
    (async () => {
      const WaveSurfer = (await import("wavesurfer.js")).default;
      if (destroyed || !ref.current) return;
      const ws = WaveSurfer.create({
        container: ref.current,
        url,
        height,
        waveColor: "#e8a33d",
        progressColor: "#f5c26b",
        cursorColor: "transparent",
        interact: true,
        minPxPerSec: pxPerSec,
        fillParent: false,
        normalize: true,
      });
      ws.on("interaction", (t: number) => onSeek?.(t));
      wsRef.current = ws;
    })();
    return () => {
      destroyed = true;
      try { wsRef.current?.destroy(); } catch {}
      wsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  useEffect(() => {
    try { wsRef.current?.zoom(pxPerSec); } catch {}
  }, [pxPerSec]);

  return <div ref={ref} className="min-w-full" />;
}
