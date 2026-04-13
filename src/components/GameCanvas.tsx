import React, { useEffect, useRef, useState } from 'react';
import { GameEngine } from '../game/engine';
import { useGameLoop } from '../hooks/useGameLoop';
import { COLORS, GOALS } from '../game/constants';

const BASE_WIDTH = 800;
const BASE_HEIGHT = 600;

export const GameCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine>(new GameEngine());
  const [dimensions, setDimensions] = useState({ width: window.innerWidth, height: window.innerHeight });
  const containerRef = useRef<HTMLDivElement>(null);
  const [, forceUpdate] = React.useReducer((x) => x + 1, 0);

  useEffect(() => {
    // Initial dimensions
    setDimensions({ width: window.innerWidth, height: window.innerHeight });
  }, []);

  const lerpColor = (a: string, b: string, amount: number) => {
    const ah = parseInt(a.replace(/#/g, ''), 16),
      ar = ah >> 16, ag = ah >> 8 & 0xff, ab = ah & 0xff,
      bh = parseInt(b.replace(/#/g, ''), 16),
      br = bh >> 16, bg = bh >> 8 & 0xff, bb = bh & 0xff,
      rr = ar + amount * (br - ar),
      rg = ag + amount * (bg - ag),
      rb = ab + amount * (bb - ab);
    return '#' + ((1 << 24) + (Math.round(rr) << 16) + (Math.round(rg) << 8) + Math.round(rb)).toString(16).slice(1);
  };

  const getSkyColors = (height: number) => {
    const ft = height / 40.0;
    const stages = [0, 100, 300, 1000];
    let stage = 0;
    for (let i = 0; i < stages.length - 1; i++) {
      if (ft >= stages[i] && ft < stages[i+1]) {
        stage = i;
        break;
      }
      if (ft >= stages[stages.length - 1]) stage = stages.length - 2;
    }

    const t = Math.min(Math.max((ft - stages[stage]) / (stages[stage+1] - stages[stage]), 0), 1);
    const bottom = lerpColor(COLORS.SKY_BOTTOM[stage], COLORS.SKY_BOTTOM[stage+1], t);
    const top = lerpColor(COLORS.SKY_TOP[stage], COLORS.SKY_TOP[stage+1], t);
    return { top, bottom };
  };

  const draw = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const engine = engineRef.current;
    // const { width, height } = dimensions; // Removed

    // Dynamic Background
    const { top, bottom } = getSkyColors(engine.playerY);
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, top);
    gradient.addColorStop(1, bottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Stars at high altitude
    if (engine.playerY > 4000) {
      const starOpacity = Math.min((engine.playerY - 4000) / 4000, 1);
      ctx.fillStyle = `rgba(255, 255, 255, ${starOpacity})`;
      for (let i = 0; i < 50; i++) {
        const x = (Math.sin(i * 123.45) * 0.5 + 0.5) * width;
        const y = (Math.cos(i * 678.9) * 0.5 + 0.5) * height;
        ctx.fillRect(x, y, 2, 2);
      }
    }

    const scale = Math.min(width / BASE_WIDTH, height / BASE_HEIGHT);
    const offsetX = (width - BASE_WIDTH * scale) / 2;
    const offsetY = (height - BASE_HEIGHT * scale) / 2;

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // Apply game camera
    const camScale = engine.camScale + engine.camScaleBounce;
    const scaledWidth = BASE_WIDTH / camScale;
    const scaledHeight = BASE_HEIGHT / camScale;

    ctx.save();
    ctx.scale(camScale, camScale);
    ctx.translate((scaledWidth - BASE_WIDTH) * 0.5, (scaledHeight - BASE_HEIGHT));

    // Draw Clouds
    ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
    for (let i = 0; i < 10; i++) {
      const cx = (Math.sin(i * 500) * 0.5 + 0.5) * scaledWidth * 2 - scaledWidth * 0.5;
      const cy = -i * 800 - 400;
      const cw = 200 + Math.sin(i) * 100;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw, cw * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw Trampoline
    ctx.save();
    ctx.translate(BASE_WIDTH * 0.5, BASE_HEIGHT - 120);
    
    // Grass
    ctx.fillStyle = COLORS.GRASS;
    ctx.fillRect(-scaledWidth / 2, 0, scaledWidth, 240);

    // Poles
    ctx.strokeStyle = COLORS.TRAMPOLINE;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(-196, -20); ctx.lineTo(-196, 80);
    ctx.moveTo(196, -20); ctx.lineTo(196, 80);
    ctx.stroke();

    // Mesh
    ctx.save();
    ctx.translate(0, Math.sin(engine.trampShakeAngle * Math.PI / 180.0) * engine.trampShakeAmount);
    ctx.beginPath();
    ctx.moveTo(-200, 0); ctx.lineTo(200, 0);
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    // Draw Particles
    engine.particles.forEach(p => {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.min(p.life * 2, 1);
      ctx.fillRect(BASE_WIDTH * 0.5 + p.x - p.size / 2, (BASE_HEIGHT - 170) - p.y - p.size / 2, p.size, p.size);
    });
    ctx.globalAlpha = 1.0;

    // Draw Trail
    engine.trail.forEach((p, i) => {
      ctx.save();
      ctx.translate(BASE_WIDTH * 0.5 + p.x, (BASE_HEIGHT - 170) - p.y);
      ctx.rotate(p.angle * Math.PI / 180.0);
      ctx.fillStyle = COLORS.PLAYER;
      ctx.globalAlpha = p.opacity * (1 - i / engine.trail.length);
      ctx.fillRect(-40, -88, 80, 96);
      ctx.restore();
    });
    ctx.globalAlpha = 1.0;

    // Draw Player
    ctx.save();
    ctx.translate(BASE_WIDTH * 0.5 + engine.playerX, (BASE_HEIGHT - 170) - engine.playerY);
    ctx.rotate(engine.playerAngle * Math.PI / 180.0);
    ctx.translate(0, -40);

    // Head
    ctx.fillStyle = COLORS.PLAYER;
    ctx.fillRect(-40, -48, 80, 96);

    // Eye
    ctx.save();
    if (engine.blinkTime > 0.0 || engine.fallOut) {
      ctx.translate(-4, 4);
      ctx.fillStyle = "#000";
      ctx.fillRect(-20, -20, 40, 40);
      ctx.fillStyle = COLORS.PLAYER;
      ctx.fillRect(-17, -17, 34, 34);
    } else {
      ctx.translate(-4, 4);
      ctx.fillStyle = COLORS.PLAYER_EYE;
      ctx.fillRect(-20, -20, 40, 40);
      const pupilOffset = Math.max(Math.min((engine.playerVel / 1000), 1.0), 0.0) * 7.0;
      ctx.translate(-8, 4 - pupilOffset);
      ctx.fillStyle = COLORS.PLAYER_PUPIL;
      ctx.fillRect(-8, -12, 16, 24);
    }
    ctx.restore();

    // Leg
    ctx.translate(-4, 4);
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    if (!engine.isTouching || engine.mainMenu) {
      ctx.translate(8, 40);
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(0, 60);
      ctx.stroke();
    } else {
      ctx.translate(8, 40);
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(-30, 20);
      ctx.lineTo(0, 40);
      ctx.stroke();
    }

    ctx.restore();
    ctx.restore();

    // Draw UI (Popups)
    engine.popups.forEach(popup => {
      const popupPct = Math.min(popup.time / 0.1, 1.0);
      const offsetAnglePct = Math.min(popup.time / 0.4, 1.0);
      const xOffset = Math.sin(offsetAnglePct * Math.PI * 0.5) * 25.0;
      const yOffset = Math.sin(offsetAnglePct * Math.PI * 0.5) * 50.0;
      const startSize = popup.smallSize ? 20 : 30;
      const sizeMult = popup.smallSize ? 10 : 25;
      const size = startSize + Math.sin(popupPct * Math.PI * 0.75) * sizeMult;

      ctx.save();
      ctx.translate(popup.x + xOffset, popup.y - yOffset);
      ctx.rotate(-5 * Math.PI / 180.0);
      ctx.font = `bold ${size}px Inter, sans-serif`;
      ctx.textAlign = "center";
      
      // Shadow
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.fillText(popup.text, 2, 2);
      
      // Text
      ctx.fillStyle = popup.color;
      ctx.fillText(popup.text, 0, 0);
      ctx.restore();
    });

    ctx.restore();
  };

  useGameLoop((dt) => {
    engineRef.current.update(dt);
    const canvas = canvasRef.current;
    if (canvas) {
      const dpr = window.devicePixelRatio || 1;
      const width = window.innerWidth;
      const height = window.innerHeight;
      
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        setDimensions({ width, height });
      }

      const ctx = canvas.getContext('2d', { alpha: false });
      if (ctx) {
        ctx.save();
        ctx.scale(dpr, dpr);
        draw(ctx, width, height);
        ctx.restore();
      }
    }
    forceUpdate();
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        engineRef.current.setTouching(true);
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        engineRef.current.setTouching(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const handlePointerDown = () => engineRef.current.setTouching(true);
  const handlePointerUp = () => engineRef.current.setTouching(false);

  return (
    <div 
      ref={containerRef}
      className="fixed inset-0 overflow-hidden bg-black flex items-center justify-center select-none touch-none"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          height: '100%',
          display: 'block'
        }}
      />
      
      {/* HUD Overlay */}
      {!engineRef.current.mainMenu && (
        <div className="absolute inset-0 pointer-events-none p-4 md:p-6 flex flex-col justify-between font-sans">
          <div className="flex justify-between items-start gap-2">
            <div className="bg-black/20 backdrop-blur-md p-3 md:p-4 rounded-xl md:rounded-2xl border border-white/10 text-white space-y-1">
              <div className="text-xl md:text-2xl font-black tracking-tight">
                {Math.floor(engineRef.current.playerY / 40.0)} <span className="text-xs md:text-sm font-medium opacity-60">FT</span>
                <div className="text-[8px] md:text-[10px] font-bold uppercase tracking-widest opacity-40 mt-0.5 md:mt-1">
                  BEST: {localStorage.getItem("ohflip.maxHeightFt") || 0} FT
                </div>
              </div>
              <div className="h-px bg-white/10 w-full" />
              <div className="text-xl md:text-2xl font-black tracking-tight">
                {engineRef.current.totalFlips} <span className="text-xs md:text-sm font-medium opacity-60">FLIPS</span>
                <div className="text-[8px] md:text-[10px] font-bold uppercase tracking-widest opacity-40 mt-0.5 md:mt-1">
                  BEST: {localStorage.getItem("ohflip.maxTotalFlips") || 0}
                </div>
              </div>
            </div>
            
            <div className="text-right max-w-[50%]">
              {engineRef.current.goalIdx < GOALS.length ? (
                <div className={`bg-black/20 backdrop-blur-md p-3 md:p-4 rounded-xl md:rounded-2xl border border-white/10 transition-all duration-300 ${engineRef.current.goalCompleteTime > 0 ? 'scale-105 md:scale-110 border-yellow-400/50 bg-yellow-400/10' : ''}`}>
                  <div className="text-[8px] md:text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-0.5 md:mb-1">Goal #{engineRef.current.goalIdx + 1}</div>
                  <div className={`text-sm md:text-lg font-black text-white leading-tight ${engineRef.current.goalCompleteTime > 0 ? 'text-yellow-400' : ''}`}>
                    {GOALS[engineRef.current.goalIdx].text}
                  </div>
                </div>
              ) : (
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    engineRef.current.resetAll();
                  }}
                  className="bg-orange-500 hover:bg-orange-400 p-3 md:p-4 rounded-xl md:rounded-2xl border border-white/20 shadow-xl pointer-events-auto cursor-pointer transition-all active:scale-95 group"
                >
                  <div className="text-[8px] md:text-[10px] font-black uppercase tracking-[0.2em] text-white/60 mb-0.5 md:mb-1">All Goals Complete!</div>
                  <div className="text-sm md:text-lg font-black text-white group-hover:scale-105 transition-transform">Reset & Play Again?</div>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Menu Overlay */}
      {engineRef.current.mainMenu && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none bg-black/10 backdrop-blur-[2px]">
          <div className="transform -rotate-2 text-center">
            <h1 className="text-[15vw] md:text-[120px] font-black text-black relative leading-none">
              oh, flip!
              <span className="absolute -top-2 -left-2 text-orange-500">oh, flip!</span>
            </h1>
            <p className="text-[4vw] md:text-[32px] font-black text-black relative mt-4 tracking-tighter italic">
              a game about backflips
              <span className="absolute -top-0.5 -left-0.5 text-white">a game about backflips</span>
            </p>
          </div>
          
          <div className="mt-16 md:mt-32 text-center animate-pulse">
            <div className="bg-white/10 backdrop-blur-xl px-6 py-3 md:px-8 md:py-4 rounded-full border border-white/20">
              <p className="text-sm md:text-xl font-black text-white tracking-widest uppercase">
                Tap or Space to Start
              </p>
            </div>
          </div>

          <div className="absolute bottom-8 md:bottom-12 text-center px-6 max-w-md">
            <p className="text-[10px] md:text-xs font-bold text-white/60 uppercase tracking-[0.2em] md:tracking-[0.3em] leading-relaxed">
              Hold Space or Tap to Flip <span className="mx-1 md:mx-2 text-orange-500">•</span> Land upright to gain height
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
