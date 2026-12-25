"use client";

import { useEffect, useRef } from "react";
import { drawStamp } from "./motifs";

// A band of cloth: repeats the given stamps to fill whatever box it is in.
export default function Strip({ motifs, size = 42, color = "#eef2f8", className = "" }) {
  const ref = useRef(null);
  const key = motifs.join();
  useEffect(() => {
    const canvas = ref.current;
    const draw = () => {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) return;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      const ctx = canvas.getContext("2d");
      ctx.scale(dpr, dpr);
      const rows = Math.max(1, Math.round(h / size));
      const cell = h / rows;
      const list = key.split(",").map(Number);
      for (let y = 0; y < rows; y++)
        for (let x = 0; x * cell < w; x++)
          drawStamp(ctx, list[(x + y) % list.length], x * cell + cell * 0.08, y * cell + cell * 0.08, cell * 0.84, color, 0.045);
    };
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [key, size, color]);
  return <canvas ref={ref} className={`ad-strip ${className}`} aria-hidden="true" />;
}
