"use client";

import { useEffect, useRef, useState } from "react";
import { CoverArt } from "@/components/cover-art";
import type { CoverCopy, CoverTemplateId, PillarId } from "@/lib/types";

interface ScaledCoverProps {
  template: CoverTemplateId;
  cover: CoverCopy;
  pillar: PillarId;
  author: string;
}

export function ScaledCover({
  template,
  cover,
  pillar,
  author,
}: ScaledCoverProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    const update = () => {
      setScale(frame.clientWidth / 360);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  const label = cover.headline.replace(/\n/g, " ");

  return (
    <div
      ref={frameRef}
      role="img"
      aria-label={`Cover preview: ${label}`}
      className="relative w-full overflow-hidden rounded-[22px] shadow-lift ring-1 ring-black/5"
      style={{ height: 480 * scale }}
    >
      <div
        style={{
          width: 360,
          height: 480,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      >
        <CoverArt
          template={template}
          cover={cover}
          pillar={pillar}
          author={author}
        />
      </div>
    </div>
  );
}
