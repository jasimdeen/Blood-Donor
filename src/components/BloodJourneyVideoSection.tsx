import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  CheckCircle2,
  Droplets,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import scene1Entrance from '../assets/images/journey_scene_1_entrance.jpg';
import scene2Registration from '../assets/images/journey_scene_2_registration.jpg';
import scene3Checkup from '../assets/images/journey_scene_3_checkup.jpg';
import scene4Donation from '../assets/images/journey_scene_4_donation.jpg';
import scene5Testing from '../assets/images/journey_scene_5_testing.jpg';
import scene6Storage from '../assets/images/journey_scene_6_storage.jpg';
import scene7SavingLives from '../assets/images/journey_scene_7_saving_lives.jpg';
import { useLanguage } from '../context/LanguageContext.tsx';
import { ambientCinemaAudio } from '../utils/ambientAudio.ts';

const STORAGE_BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;

interface JourneyScene {
  id: string;
  stepNumber: string;
  shortTitle: string;
  title: string;
  caption: string;
  highlightQuote?: string;
  image?: string;
  motionClass: string;
  durationMs: number;
  clinicalBadge?: string;
  vitals?: Array<{ label: string; value: string }>;
  showBloodGroups?: boolean;
  isFinale?: boolean;
}

const JOURNEY_SCENES: JourneyScene[] = [
  {
    id: 'welcome',
    stepNumber: '01',
    shortTitle: 'Welcome',
    title: 'Welcome to Blood Donation',
    caption:
      'A voluntary donor arrives at a modern hospital blood donation centre where every unit begins a journey of care.',
    highlightQuote: 'Every Drop Counts – Save Lives',
    image: scene1Entrance,
    motionClass: 'animate-cinema-kb-in',
    durationMs: 5500,
    clinicalBadge: 'Hospital Reception Wing · Open 24x7',
  },
  {
    id: 'registration',
    stepNumber: '02',
    shortTitle: 'Registration',
    title: 'Donor Registration',
    caption:
      'Trained hospital coordinators verify donor identity, age, and donation history digitally at the reception desk.',
    image: scene2Registration,
    motionClass: 'animate-cinema-kb-pan',
    durationMs: 5200,
    clinicalBadge: 'Digital Intake Verified',
    vitals: [
      { label: 'Intake Check', value: 'Age 18–65 Verified' },
      { label: 'Privacy', value: 'Protected Record' },
    ],
  },
  {
    id: 'checkup',
    stepNumber: '03',
    shortTitle: 'Health Checkup',
    title: 'Pre-Donation Health Checkup',
    caption:
      'A nurse measures blood pressure and haemoglobin while the duty physician confirms safe donor eligibility.',
    image: scene3Checkup,
    motionClass: 'animate-cinema-kb-out',
    durationMs: 5500,
    clinicalBadge: 'Medical Clearance Approved',
    vitals: [
      { label: 'Blood Pressure', value: '120 / 80 mmHg' },
      { label: 'Haemoglobin', value: '13.8 g/dL · Cleared' },
    ],
  },
  {
    id: 'donation',
    stepNumber: '04',
    shortTitle: 'Donation',
    title: 'Safe Voluntary Blood Donation',
    caption:
      'Resting comfortably in an ergonomic donation chair, the donor is assisted by a trained nurse using sterile single-use collection bags.',
    image: scene4Donation,
    motionClass: 'animate-cinema-kb-in',
    durationMs: 5500,
    clinicalBadge: 'Sterile · Single-Use Collection Kit',
    vitals: [
      { label: 'Collection Time', value: '8–10 Minutes' },
      { label: 'Safety', value: '100% Sterile Disposable' },
    ],
  },
  {
    id: 'testing',
    stepNumber: '05',
    shortTitle: 'Testing',
    title: 'Laboratory Screening & Labelling',
    caption:
      'Every collected sample is barcoded, tested in the hematology laboratory, and signed off by clinical specialists.',
    image: scene5Testing,
    motionClass: 'animate-cinema-kb-pan',
    durationMs: 5500,
    clinicalBadge: 'Quality & Serology Screening',
    vitals: [
      { label: 'Grouping', value: 'ABO & Rh Typed' },
      { label: 'Report Status', value: 'Lab Cleared' },
    ],
  },
  {
    id: 'storage',
    stepNumber: '06',
    shortTitle: 'Storage',
    title: 'Temperature-Controlled Blood Storage',
    caption:
      'Approved blood components are categorized by blood group and preserved safely inside monitored hospital blood bank refrigerators.',
    image: scene6Storage,
    motionClass: 'animate-cinema-kb-out',
    durationMs: 6000,
    clinicalBadge: 'Cold Chain Monitored · 2°C – 6°C',
    showBloodGroups: true,
  },
  {
    id: 'saving-lives',
    stepNumber: '07',
    shortTitle: 'Saving Lives',
    title: 'Delivering Hope & Gratitude',
    caption:
      'Hospital staff transport compatible blood units directly to patient care — turning one quiet act of generosity into recovery and joy.',
    image: scene7SavingLives,
    motionClass: 'animate-cinema-kb-in',
    durationMs: 6000,
    clinicalBadge: 'Compatible Unit Dispatched',
  },
  {
    id: 'finale',
    stepNumber: '08',
    shortTitle: 'Save Lives',
    title: 'Donate Blood, Save Lives',
    caption: "Be Someone's Reason to Smile.",
    image: scene7SavingLives,
    motionClass: 'animate-cinema-kb-out',
    durationMs: 6500,
    isFinale: true,
  },
];

export function BloodJourneyVideoSection() {
  const { lang } = useLanguage();
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [inView, setInView] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [sceneProgress, setSceneProgress] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const currentScene = JOURNEY_SCENES[currentIndex];

  // Smooth scroll-reveal + play when scrolled into viewport
  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
          }
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Stop ambient music on unmount
  useEffect(() => {
    return () => {
      ambientCinemaAudio.stop();
    };
  }, []);

  // Sync Web Audio music when paused or muted
  useEffect(() => {
    if (!isPlaying && ambientCinemaAudio.isPlaying()) {
      ambientCinemaAudio.stop();
    } else if (isPlaying && musicEnabled && !ambientCinemaAudio.isPlaying()) {
      ambientCinemaAudio.start();
    }
  }, [isPlaying, musicEnabled]);

  // Listen to fullscreen changes
  useEffect(() => {
    function handleFsChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Scene timeline timer & smooth progress indicator
  useEffect(() => {
    if (!inView || !isPlaying) return;

    const duration = currentScene.durationMs;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const pct = Math.min(100, (elapsed / duration) * 100);
      setSceneProgress(pct);

      if (elapsed >= duration) {
        setCurrentIndex((prev) => (prev + 1) % JOURNEY_SCENES.length);
        return;
      }
      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [inView, isPlaying, currentIndex, currentScene.durationMs]);

  const selectScene = useCallback((idx: number) => {
    setCurrentIndex((idx + JOURNEY_SCENES.length) % JOURNEY_SCENES.length);
    setSceneProgress(0);
  }, []);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      const next = !prev;
      if (!next && ambientCinemaAudio.isPlaying()) {
        ambientCinemaAudio.stop();
      } else if (next && musicEnabled) {
        ambientCinemaAudio.start();
      }
      return next;
    });
  }, [musicEnabled]);

  const handleToggleMusic = useCallback(() => {
    setMusicEnabled((prev) => {
      const next = !prev;
      if (next) {
        ambientCinemaAudio.start();
        if (!isPlaying) setIsPlaying(true);
      } else {
        ambientCinemaAudio.stop();
      }
      return next;
    });
  }, [isPlaying]);

  const handleToggleFullscreen = useCallback(async () => {
    const el = stageRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen unavailable on restricted contexts
    }
  }, []);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: ny * -2.2, y: nx * 2.6 });
  }

  function handlePointerLeave() {
    setTilt({ x: 0, y: 0 });
  }

  return (
    <section
      ref={sectionRef}
      aria-labelledby="blood-journey-video-heading"
      className={`max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 transition-all duration-700 ease-out ${
        inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
      }`}
    >
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-red-700">
            <Droplets className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {lang === 'ta'
                ? 'மருத்துவமனை இரத்த தானப் பயணம்'
                : 'Cinematic Hospital Journey · 7 Stages'}
            </span>
          </p>
          <h2
            id="blood-journey-video-heading"
            className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-zinc-950 text-balance"
          >
            {lang === 'ta'
              ? 'உங்கள் ஒரு துளி இரத்தம் மருத்துவமனையில் உயிரை எவ்வாறு காக்கிறது'
              : 'From Welcome to Saving Lives — Inside a Modern Blood Donation Centre'}
          </h2>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-zinc-600 shrink-0">
          <span className="px-2.5 py-1 rounded-full bg-zinc-100 border border-zinc-200">
            Scene {currentScene.stepNumber} / 0{JOURNEY_SCENES.length}
          </span>
          <button
            type="button"
            onClick={handleToggleMusic}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-sans font-semibold transition-colors ${
              musicEnabled
                ? 'bg-red-700 text-white border-red-700'
                : 'bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-50'
            }`}
          >
            {musicEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{musicEnabled ? 'Soft Music On' : 'Play Soft Music'}</span>
          </button>
        </div>
      </div>

      {/* Cinematic 3D Viewport */}
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            selectScene(currentIndex + 1);
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            selectScene(currentIndex - 1);
          } else if (e.key === ' ') {
            e.preventDefault();
            handleTogglePlay();
          }
        }}
        className="relative rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-800 shadow-2xl select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
        style={{ perspective: '1200px' }}
      >
        <div className="relative w-full min-h-[380px] sm:aspect-video max-h-[620px] overflow-hidden">
          {/* Crossfading 3D Depth Image Layers */}
          {JOURNEY_SCENES.map((scene, idx) => {
            const isActive = idx === currentIndex;
            if (!scene.image) return null;
            return (
              <div
                key={scene.id}
                aria-hidden={!isActive}
                className={`absolute inset-0 transition-opacity duration-1000 ease-out ${
                  isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                }`}
                style={{
                  transform: isActive
                    ? `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) translateZ(0)`
                    : 'none',
                  transition: 'opacity 1000ms ease-out, transform 300ms ease-out',
                }}
              >
                <img
                  src={scene.image}
                  alt={scene.title}
                  className={`w-full h-full object-cover ${
                    isActive && isPlaying ? scene.motionClass : 'scale-105'
                  } ${scene.isFinale ? 'blur-[2px] brightness-50' : 'brightness-[0.82]'}`}
                />
              </div>
            );
          })}

          {/* Volumetric Cinematic Gradient & Light Sweep */}
          <div
            aria-hidden="true"
            className="absolute inset-0 z-20 bg-gradient-to-t from-zinc-950/90 via-zinc-950/35 to-zinc-950/45 pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-1/3 z-20 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-cinema-sweep pointer-events-none"
          />

          {/* Small Subtle Animated Blood Drop Elements */}
          <div aria-hidden="true" className="absolute inset-0 z-20 overflow-hidden pointer-events-none">
            <span
              className="absolute top-6 right-[14%] w-2 h-2.5 rounded-full bg-red-500/70 blur-[0.3px] animate-cinema-droplet"
              style={{ animationDelay: '0s' }}
            />
            <span
              className="absolute top-12 right-[22%] w-1.5 h-2 rounded-full bg-red-400/60 animate-cinema-droplet"
              style={{ animationDelay: '1.2s' }}
            />
            <span
              className="absolute top-8 left-[18%] w-1.5 h-2 rounded-full bg-red-500/50 animate-cinema-droplet"
              style={{ animationDelay: '2.1s' }}
            />
          </div>

          {/* Top Clinical Status HUD */}
          <div className="absolute top-4 left-4 right-4 sm:top-6 sm:left-6 sm:right-6 z-30 flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-950/65 backdrop-blur-md border border-white/15 text-[11px] sm:text-xs font-medium text-white">
              <span className="relative flex h-2 w-2">
                <span
                  className={`${
                    isPlaying ? 'animate-ping' : ''
                  } absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75`}
                />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-600" />
              </span>
              <span className="font-mono tracking-tight">
                {currentScene.isFinale
                  ? 'UyirBlood · Tamil Nadu Network'
                  : `SCENE ${currentScene.stepNumber} · ${currentScene.shortTitle.toUpperCase()}`}
              </span>
            </div>

            {currentScene.clinicalBadge && (
              <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs font-medium text-zinc-100">
                <Activity className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                <span>{currentScene.clinicalBadge}</span>
              </div>
            )}
          </div>

          {/* Center Display Overlay — Scene 1 Quote, Scene 6 Blood Bank Labels, or Final Screen */}
          {currentScene.isFinale ? (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center text-center px-6 py-12">
              <div className="w-12 h-12 rounded-2xl bg-red-700/90 border border-red-400/40 flex items-center justify-center shadow-lg mb-4">
                <Droplets className="w-6 h-6 text-white" aria-hidden="true" />
              </div>
              <h3 className="font-display text-3xl sm:text-5xl font-bold text-white tracking-tight text-balance">
                Donate Blood, Save Lives
              </h3>
              <p className="mt-3 text-base sm:text-xl text-zinc-200 font-medium">
                Be Someone&apos;s Reason to Smile.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/become-donor"
                  className="px-5 py-2.5 min-h-[44px] inline-flex items-center justify-center bg-red-700 hover:bg-red-800 text-white text-sm font-semibold rounded-lg transition-colors shadow-md"
                >
                  Become a Donor
                </Link>
                <Link
                  to="/request-blood"
                  className="px-5 py-2.5 min-h-[44px] inline-flex items-center justify-center bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white text-sm font-semibold rounded-lg transition-colors"
                >
                  Request Blood
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    selectScene(0);
                    setIsPlaying(true);
                  }}
                  className="px-4 py-2.5 min-h-[44px] inline-flex items-center gap-1.5 bg-zinc-900/80 hover:bg-zinc-900 border border-white/20 text-zinc-200 text-sm font-medium rounded-lg transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  Replay
                </button>
              </div>
            </div>
          ) : (
            <div className="absolute inset-x-4 bottom-4 sm:inset-x-6 sm:bottom-6 z-30 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              {/* Left Narration & Quote */}
              <div className="max-w-2xl space-y-2">
                {currentScene.highlightQuote && (
                  <p className="inline-block px-3 py-1 rounded-lg bg-red-700/90 text-white font-display text-lg sm:text-2xl font-bold tracking-tight shadow-sm">
                    “{currentScene.highlightQuote}”
                  </p>
                )}
                <h3 className="font-display text-xl sm:text-3xl font-bold text-white tracking-tight">
                  {currentScene.title}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed max-w-xl">
                  {currentScene.caption}
                </p>
              </div>

              {/* Right Clinical Vitals or Scene 6 Medical Blood Group Labels */}
              {currentScene.showBloodGroups ? (
                <div className="bg-zinc-950/75 backdrop-blur-md border border-white/15 rounded-xl p-3 sm:p-4 max-w-xs w-full">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-300 mb-2">
                    Blood Bank Refrigerator Inventory
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {STORAGE_BLOOD_GROUPS.map((bg) => (
                      <span
                        key={bg}
                        className="px-2 py-1.5 rounded-md bg-white/10 border border-white/15 text-center font-display text-xs sm:text-sm font-bold text-white"
                      >
                        {bg}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                currentScene.vitals && (
                  <div className="flex flex-wrap sm:flex-nowrap gap-2.5 shrink-0">
                    {currentScene.vitals.map((v) => (
                      <div
                        key={v.label}
                        className="bg-zinc-950/70 backdrop-blur-md border border-white/15 rounded-xl px-3.5 py-2.5 min-w-[135px]"
                      >
                        <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                          {v.label}
                        </p>
                        <p className="mt-0.5 text-xs sm:text-sm font-semibold text-white flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>{v.value}</span>
                        </p>
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>
          )}
        </div>

        {/* Bottom Cinema Control Bar */}
        <div className="bg-zinc-900 border-t border-zinc-800 px-4 py-3 space-y-2.5">
          {/* Thin Segmented Progress Scrubbers */}
          <div className="grid grid-cols-8 gap-1.5" role="tablist" aria-label="Video scenes">
            {JOURNEY_SCENES.map((scene, idx) => {
              const widthPct =
                idx < currentIndex ? 100 : idx === currentIndex ? sceneProgress : 0;
              return (
                <button
                  key={scene.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === currentIndex}
                  aria-label={`Jump to Scene ${scene.stepNumber}: ${scene.title}`}
                  onClick={() => selectScene(idx)}
                  className="group py-1.5 text-left focus:outline-none"
                >
                  <div className="h-1.5 w-full rounded-full bg-zinc-700 overflow-hidden">
                    <div
                      className="h-full bg-red-600 transition-[width] duration-75"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Transport Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label={isPlaying ? 'Pause video' : 'Play video'}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold transition-colors"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>
              <button
                type="button"
                onClick={() => selectScene(currentIndex - 1)}
                aria-label="Previous scene"
                className="p-2 min-h-[36px] min-w-[36px] rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-colors"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => selectScene(currentIndex + 1)}
                aria-label="Next scene"
                className="p-2 min-h-[36px] min-w-[36px] rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-colors"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-xs text-zinc-400">
                {currentScene.stepNumber}. {currentScene.title}
              </span>
              <button
                type="button"
                onClick={() => void handleToggleFullscreen()}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen view'}
                className="p-2 min-h-[36px] min-w-[36px] rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-colors"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Storyboard Chapter Strip */}
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {JOURNEY_SCENES.map((scene, idx) => {
          const active = idx === currentIndex;
          return (
            <button
              key={scene.id}
              type="button"
              onClick={() => selectScene(idx)}
              className={`text-left px-3 py-2.5 rounded-xl border transition-all ${
                active
                  ? 'bg-red-50 border-red-300 text-red-950 shadow-xs'
                  : 'bg-white border-zinc-200 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50'
              }`}
            >
              <span
                className={`block font-mono text-[11px] font-semibold ${
                  active ? 'text-red-700' : 'text-zinc-400'
                }`}
              >
                {scene.stepNumber}
              </span>
              <span className="block text-xs font-semibold truncate mt-0.5">
                {scene.shortTitle}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
