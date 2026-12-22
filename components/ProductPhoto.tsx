"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { Finish, lessons } from "@/lib/product-lessons";

export function ProductPhoto({ finish, item, priority, sizes = "(max-width: 880px) 520px, 960px" }: {
  finish: Finish;
  item: (typeof lessons)[number];
  priority: boolean;
  sizes?: string;
}) {
  // Keep the previous finish visible while the next photo is loading.
  const [visible, setVisible] = useState({ current: finish, previous: finish });
  const frames = Array.from(new Set([visible.previous, visible.current, finish]));

  // A photo still mounted after a crossfade will not emit another load event.
  useEffect(() => {
    if (finish === visible.previous && finish !== visible.current) {
      setVisible({ current: finish, previous: visible.current });
    }
  }, [finish, visible]);

  return frames.map((frame) => (
    <Image
      key={frame.image}
      src={frame.image}
      alt=""
      fill
      draggable={false}
      priority={priority && frame === item.finishes[0]}
      sizes={sizes}
      style={{ transform: item.transform, clipPath: item.crop, opacity: frame === visible.current ? 1 : 0 }}
      onLoad={frame === finish && frame !== visible.current
        ? () => setVisible({ current: frame, previous: visible.current })
        : undefined}
    />
  ));
}
