"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Clock, ShieldCheck } from "lucide-react";

interface HeroPhotoStageProps {
  src: string;
  alt: string;
  locationLabel: string;
}

export default function HeroPhotoStage({
  src,
  alt,
  locationLabel,
}: HeroPhotoStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 40, active: false });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 6,
      ry: (x - 0.5) * 7,
      gx: x * 100,
      gy: y * 100,
      active: true,
    });
  };

  const handleLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 40, active: false });
  };

  return (
    <div
      ref={stageRef}
      className="hero-stage"
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      <div
        className={`hero-stage-card ${tilt.active ? "is-tilting" : ""}`}
        style={{
          transform: `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        <div className="hero-stage-photo">
          <Image
            src={src}
            alt={alt}
            fill
            priority
            sizes="(max-width: 960px) 100vw, 50vw"
          />
          <div
            className="hero-stage-sheen"
            style={{
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,250,242,0.18), transparent 58%)`,
            }}
            aria-hidden="true"
          />
        </div>

        {/* Floating real-depth badge top-left */}
        <div className="hero-float-badge hero-float-badge--top">
          <Clock size={14} strokeWidth={2} />
          <span>Open 24×7</span>
        </div>

        {/* Floating real-depth info card bottom-left */}
        <div className="hero-float-badge hero-float-badge--bottom">
          <ShieldCheck size={16} strokeWidth={2} />
          <div>
            <strong>Calm Reading Hall</strong>
            <span>{locationLabel}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
