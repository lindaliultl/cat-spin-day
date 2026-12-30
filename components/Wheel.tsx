
import React, { useRef, useEffect, useState } from 'react';
import { Activity } from '../types';

interface WheelProps {
  items: Activity[];
  isSpinning: boolean;
  onSpinEnd: (selectedItem: string) => void;
  spinTrigger: number;
  isMuted?: boolean;
  emptyLabel?: string;
}

export const Wheel: React.FC<WheelProps> = ({ items, isSpinning, onSpinEnd, spinTrigger, isMuted, emptyLabel }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rotation, setRotation] = useState(0);
  // Initializing with undefined to satisfy TypeScript's requirement for 1 argument in some configurations
  const animationRef = useRef<number | undefined>(undefined);
  const lastTickIndexRef = useRef<number>(-1);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const getAudioCtx = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  };

  const playTick = () => {
    if (isMuted) return;
    try {
      const ctx = getAudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      // Graceful "glassy" tick
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2800, ctx.currentTime);
      
      gain.gain.setValueAtTime(0.015, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.015);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.02);
    } catch (e) {
      // Silent fail
    }
  };

  const draw = (currentRotation: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const centerX = size / 2;
    const centerY = size / 2;
    const radius = size / 2 - 10;
    const count = items.length;

    ctx.clearRect(0, 0, size, size);

    if (count === 0) {
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
      ctx.strokeStyle = '#eeeeee';
      ctx.stroke();
      return;
    }

    const sliceAngle = (2 * Math.PI) / count;

    items.forEach((item, i) => {
      const angle = currentRotation + i * sliceAngle;
      
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, angle, angle + sliceAngle);
      ctx.closePath();
      
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#fcfcfc';
      ctx.fill();
      ctx.strokeStyle = '#f0f0f0';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(angle + sliceAngle / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#444444';
      ctx.font = '300 24px -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif';
      
      const maxTextWidth = radius - 60;
      let text = item.text;
      if (ctx.measureText(text).width > maxTextWidth) {
        text = text.substring(0, 10) + '...';
      }
      
      ctx.fillText(text, radius - 30, 8);
      ctx.restore();
    });

    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 0.5;
    ctx.stroke();
  };

  useEffect(() => {
    draw(rotation);
  }, [items, rotation]);

  useEffect(() => {
    if (isSpinning) {
      getAudioCtx();
      
      const startRotation = rotation;
      const spinTime = 4000 + Math.random() * 1000;
      const startTime = performance.now();
      const fullRotations = (5 + Math.random() * 3) * 2 * Math.PI;
      const targetRotation = startRotation + fullRotations + Math.random() * 2 * Math.PI;

      const animate = (currentTime: number) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / spinTime, 1);
        const ease = 1 - Math.pow(1 - progress, 5); // Sharper ease for more "weight"
        const currentRot = startRotation + (targetRotation - startRotation) * ease;
        
        if (items.length > 0) {
          const sliceAngle = (2 * Math.PI) / items.length;
          const normalizedRot = (currentRot % (2 * Math.PI));
          const pointerPos = (1.5 * Math.PI - normalizedRot + (2 * Math.PI)) % (2 * Math.PI);
          const currentIndex = Math.floor(pointerPos / sliceAngle);
          
          if (currentIndex !== lastTickIndexRef.current) {
            playTick();
            lastTickIndexRef.current = currentIndex;
          }
        }

        setRotation(currentRot);
        draw(currentRot);

        if (progress < 1) {
          animationRef.current = requestAnimationFrame(animate);
        } else {
          const sliceAngle = (2 * Math.PI) / items.length;
          const normalizedRotation = (targetRotation % (2 * Math.PI));
          const pointerPos = (1.5 * Math.PI - normalizedRotation + (2 * Math.PI)) % (2 * Math.PI);
          const winningIndex = Math.floor(pointerPos / sliceAngle) % items.length;
          
          onSpinEnd(items[winningIndex].text);
        }
      };

      animationRef.current = requestAnimationFrame(animate);
    }

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [spinTrigger]);

  return (
    <div className="relative w-full max-w-[280px] aspect-square mx-auto">
      <div className="absolute -top-1 left-1/2 -translate-x-1/2 z-10">
        <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[8px] border-t-black"></div>
      </div>
      <canvas 
        ref={canvasRef} 
        width={800} 
        height={800} 
        className="w-full h-full"
      />
      {items.length === 0 && emptyLabel && (
        <p className="absolute inset-0 grid place-items-center text-[11px] font-light italic text-gray-500">{emptyLabel}</p>
      )}
    </div>
  );
};
