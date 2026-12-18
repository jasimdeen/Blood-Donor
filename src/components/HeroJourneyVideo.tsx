import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import scene1Entrance from '../assets/images/journey_scene_1_entrance.jpg';
import scene2Registration from '../assets/images/journey_scene_2_registration.jpg';
import scene3Checkup from '../assets/images/journey_scene_3_checkup.jpg';
import scene4Donation from '../assets/images/journey_scene_4_donation.jpg';
import scene5Testing from '../assets/images/journey_scene_5_testing.jpg';
import scene6Storage from '../assets/images/journey_scene_6_storage.jpg';
import scene7SavingLives from '../assets/images/journey_scene_7_saving_lives.jpg';
import { ambientCinemaAudio } from '../utils/ambientAudio.ts';

const BLOOD_LABELS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;

interface FlowSegment {
  id: string;
  image: string;
  durationMs: number;
  headline?: string;
  subtitle?: string;
  showStorageGroups?: boolean;
  isClosing?: boolean;
  fromTransform: string;
  toTransform: string;
}

const FLOW_SEGMENTS: FlowSegment[] = [
  {
    id: 'entrance',
    image: scene1Entrance,
    durationMs: 4400,
    headline: 'Every Drop Counts – Save Lives',
    subtitle: 'Welcome to a modern voluntary blood donation centre',
    fromTransform: 'scale(1.02) translate3d(-1.5%, 0.5%, 0)',
    toTransform: 'scale(1.11) translate3d(1.2%, -0.8%, 0)',
  },
  {
    id: 'registration',
    image: scene2Registration,
    durationMs: 3900,
    subtitle: 'Seamless donor welcome and reception intake',
    fromTransform: 'scale(1.10) translate3d(1.5%, 0.4%, 0)',
    toTransform: 'scale(1.03) translate3d(-1.4%, -0.5%, 0)',
  },
  {
    id: 'checkup',
    image: scene3Checkup,
    durationMs: 3900,
    subtitle: 'Blood pressure & haemoglobin screening for donor safety',
    fromTransform: 'scale(1.03) translate3d(-1.2%, -0.6%, 0)',
    toTransform: 'scale(1.12) translate3d(1.0%, 0.6%, 0)',
  },
  {
    id: 'donation',
    image: scene4Donation,
    durationMs: 4100,
    subtitle: 'Calm, comfortable care with sterile single-use collection',
    fromTransform: 'scale(1.11) translate3d(1.4%, -0.5%, 0)',
    toTransform: 'scale(1.04) translate3d(-1.3%, 0.5%, 0)',
  },
  {
    id: 'testing',
    image: scene5Testing,
    durationMs: 3900,
    subtitle: 'Precision laboratory testing & quality verification',
    fromTransform: 'scale(1.04) translate3d(-1.5%, 0.4%, 0)',
    toTransform: 'scale(1.12) translate3d(1.4%, -0.7%, 0)',
  },
  {
    id: 'storage',
    image: scene6Storage,
    durationMs: 4400,
    subtitle: 'Temperature-controlled blood bank storage',
    showStorageGroups: true,
    fromTransform: 'scale(1.10) translate3d(0.8%, 0.8%, 0)',
    toTransform: 'scale(1.03) translate3d(-0.8%, -0.8%, 0)',
  },
  {
    id: 'saving-lives',
    image: scene7SavingLives,
    durationMs: 4400,
    subtitle: 'Compatible units delivered in time — bringing hope & gratitude',
    fromTransform: 'scale(1.03) translate3d(-1.2%, 0.5%, 0)',
    toTransform: 'scale(1.12) translate3d(1.0%, -0.6%, 0)',
  },
  {
    id: 'closing',
    image: scene7SavingLives,
    durationMs: 4800,
    isClosing: true,
    fromTransform: 'scale(1.12) translate3d(0.8%, -0.5%, 0)',
    toTransform: 'scale(1.05) translate3d(-0.6%, 0.4%, 0)',
  },
];

const TOTAL_DURATION_MS = FLOW_SEGMENTS.reduce((sum, s) => sum + s.durationMs, 0);

function getTimelineState(elapsedMs: number) {
  const wrapped = ((elapsedMs % TOTAL_DURATION_MS) + TOTAL_DURATION_MS) % TOTAL_DURATION_MS;
  let acc = 0;
  for (let i = 0; i < FLOW_SEGMENTS.length; i += 1) {
    const seg = FLOW_SEGMENTS[i];
    if (wrapped < acc + seg.durationMs) {
      return {
        index: i,
        segmentProgress: (wrapped - acc) / seg.durationMs,
        totalProgress: wrapped / TOTAL_DURATION_MS,
      };
    }
    acc += seg.durationMs;
  }
  return { index: 0, segmentProgress: 0, totalProgress: 0 };
}

export function HeroJourneyVideo() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [inView, setInView] = useState(true);
  const [timeline, setTimeline] = useState({ index: 0, segmentProgress: 0, totalProgress: 0 });
  const [musicOn, setMusicOn] = useState(false);

  // Track visibility so animation stays effortless when scrolled offscreen
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setInView(entry.isIntersecting);
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Stop background audio on unmount
  useEffect(() => {
    return () => {
      ambientCinemaAudio.stop();
    };
  }, []);

  // Continuous unbroken timebase driving smooth scene flow
  useEffect(() => {
    if (!inView) return;
    let rafId = 0;
    const origin = performance.now() - timeline.totalProgress * TOTAL_DURATION_MS;

    const tick = (now: number) => {
      setTimeline(getTimelineState(now - origin));
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);

  // Lightweight 60fps ambient particle & tiny crimson drop shimmer canvas overlay
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !inView) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles = Array.from({ length: 14 }, (_, idx) => ({
      xFrac: ((idx * 37) % 100) / 100,
      yFrac: ((idx * 53) % 100) / 100,
      speed: 0.008 + (idx % 5) * 0.003,
      size: 1.6 + (idx % 3) * 0.9,
      isDroplet: idx % 4 === 0,
      phase: idx * 0.9,
    }));

    let last = performance.now();
    const render = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      for (const p of particles) {
        p.yFrac += (p.isDroplet ? 1 : -0.6) * p.speed * dt * 2.2;
        if (p.yFrac > 1.05) p.yFrac = -0.05;
        if (p.yFrac < -0.05) p.yFrac = 1.05;

        const px = p.xFrac * w + Math.sin(now * 0.0008 + p.phase) * 8;
        const py = p.yFrac * h;

        if (p.isDroplet) {
          ctx.fillStyle = 'rgba(220, 38, 38, 0.36)';
          ctx.beginPath();
          ctx.moveTo(px, py - p.size * 1.9);
          ctx.bezierCurveTo(
            px + p.size * 1.2,
            py - p.size * 0.3,
            px + p.size * 1.1,
            py + p.size * 1.4,
            px,
            py + p.size * 1.4
          );
          ctx.bezierCurveTo(
            px - p.size * 1.1,
            py + p.size * 1.4,
            px - p.size * 1.2,
            py - p.size * 0.3,
            px,
            py - p.size * 1.9
          );
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(rafId);
    };
  }, [inView]);

  function handleToggleMusic() {
    setMusicOn((prev) => {
      const next = !prev;
      if (next) {
        ambientCinemaAudio.start();
      } else {
        ambientCinemaAudio.stop();
      }
      return next;
    });
  }

  const current = FLOW_SEGMENTS[timeline.index];

  return (
    <div
      ref={containerRef}
      aria-label="Continuous animated blood donation journey film"
      className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-2xl overflow-hidden border border-zinc-200 bg-zinc-950 shadow-sm select-none"
      style={{ perspective: '1100px' }}
    >
      {/* Seamless Continuous Crossfading Visual Stream */}
      {FLOW_SEGMENTS.map((seg, idx) => {
        const active = idx === timeline.index;
        return (
          <div
            key={seg.id}
            aria-hidden={!active}
            className={`absolute inset-0 transition-opacity duration-[1500ms] ease-in-out ${
              active ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            <img
              src={seg.image}
              alt={seg.subtitle || seg.headline || 'Blood donation journey'}
              className={`w-full h-full object-cover will-change-transform transition-transform duration-[4600ms] ease-linear ${
                seg.isClosing ? 'blur-[3px] brightness-[0.42]' : 'brightness-[0.86]'
              }`}
              style={{
                transform: active ? seg.toTransform : seg.fromTransform,
              }}
            />
          </div>
        );
      })}

      {/* Soft Natural Vignette & Cinema Light Gradient */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-20 bg-gradient-to-t from-zinc-950/85 via-zinc-950/20 to-zinc-950/20 pointer-events-none"
      />

      {/* 60fps Subtle Atmospheric Particles & Micro-Droplets */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full z-20 pointer-events-none"
      />

      {/* Smooth Continuous Narrative Captions */}
      {current.isClosing ? (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center text-center px-6 transition-opacity duration-1000">
          <p className="font-display text-2xl sm:text-4xl font-bold text-white tracking-tight text-balance">
            Donate Blood, Save Lives
          </p>
          <p className="mt-2.5 text-sm sm:text-lg text-zinc-200 font-medium">
            Be Someone&apos;s Reason to Smile.
          </p>
        </div>
      ) : (
        <div className="absolute inset-x-4 bottom-4 sm:inset-x-6 sm:bottom-5 z-30 pr-12 space-y-2">
          {current.headline && (
            <p className="inline-block px-3 py-1 rounded-md bg-red-700/90 text-white font-display text-base sm:text-xl font-bold tracking-tight shadow-xs">
              {current.headline}
            </p>
          )}

          {current.showStorageGroups && (
            <div className="flex flex-wrap gap-1.5 pb-1">
              {BLOOD_LABELS.map((bg) => (
                <span
                  key={bg}
                  className="px-2 py-0.5 rounded bg-zinc-950/75 backdrop-blur-xs border border-white/20 font-display text-xs font-bold text-white"
                >
                  {bg}
                </span>
              ))}
            </div>
          )}

          {current.subtitle && (
            <p className="text-xs sm:text-sm font-medium text-zinc-100 leading-snug drop-shadow-xs">
              {current.subtitle}
            </p>
          )}
        </div>
      )}

      {/* Subtle Corner Ambient Audio Toggle */}
      <button
        type="button"
        onClick={handleToggleMusic}
        aria-label={musicOn ? 'Mute soft background music' : 'Play soft background music'}
        title={musicOn ? 'Mute music' : 'Play soft music'}
        className="absolute bottom-3.5 right-3.5 z-40 w-9 h-9 rounded-full bg-zinc-950/60 hover:bg-zinc-950/85 backdrop-blur-md border border-white/20 text-white flex items-center justify-center transition-colors"
      >
        {musicOn ? <Volume2 className="w-4 h-4 text-red-400" /> : <VolumeX className="w-4 h-4" />}
      </button>

      {/* Whisper-Thin Unbroken Stream Progress Line */}
      <div
        aria-hidden="true"
        className="absolute bottom-0 inset-x-0 h-[2px] z-40 bg-white/15 overflow-hidden"
      >
        <div
          className="h-full bg-red-600/90 transition-none"
          style={{ width: `${(timeline.totalProgress * 100).toFixed(2)}%` }}
        />
      </div>
    </div>
  );
}
