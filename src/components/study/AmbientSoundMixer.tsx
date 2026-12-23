import { useState, useRef, useEffect, useCallback } from 'react';
import { CloudRain, Coffee, BookOpen, Flame, Volume2, VolumeX } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';

type TrackId = 'rain' | 'cafe' | 'library' | 'fireplace';

interface TrackConfig {
  id: TrackId;
  label: string;
  description: string;
  icon: typeof CloudRain;
  filterType: BiquadFilterType;
  frequency: number;
  q: number;
  noiseMode: 'white' | 'pink' | 'brown';
}

const TRACKS: TrackConfig[] = [
  {
    id: 'rain',
    label: 'Rain',
    description: 'Soft rainfall',
    icon: CloudRain,
    filterType: 'bandpass',
    frequency: 1100,
    q: 0.7,
    noiseMode: 'white',
  },
  {
    id: 'cafe',
    label: 'Cafe Murmur',
    description: 'Warm ambient hum',
    icon: Coffee,
    filterType: 'bandpass',
    frequency: 420,
    q: 0.8,
    noiseMode: 'pink',
  },
  {
    id: 'library',
    label: 'Library',
    description: 'Quiet room tone',
    icon: BookOpen,
    filterType: 'lowpass',
    frequency: 320,
    q: 0.5,
    noiseMode: 'brown',
  },
  {
    id: 'fireplace',
    label: 'Fireplace',
    description: 'Deep hearth warmth',
    icon: Flame,
    filterType: 'lowpass',
    frequency: 180,
    q: 0.9,
    noiseMode: 'brown',
  },
];

interface ActiveNode {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

function createNoiseBuffer(ctx: AudioContext, mode: 'white' | 'pink' | 'brown'): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = sampleRate * 2;
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const output = buffer.getChannelData(0);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let lastOut = 0;

  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    if (mode === 'white') {
      output[i] = white * 0.25;
    } else if (mode === 'pink') {
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      output[i] = (b0 + b1 + b2 + white * 0.1) * 0.35;
    } else {
      lastOut = (lastOut + 0.02 * white) / 1.02;
      output[i] = lastOut * 2.2;
    }
  }

  return buffer;
}

export const AmbientSoundMixer = ({ compact = false }: { compact?: boolean }) => {
  const [volumes, setVolumes] = useState<Record<TrackId, number>>({
    rain: 0,
    cafe: 0,
    library: 0,
    fireplace: 0,
  });
  const [isMuted, setIsMuted] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const nodesRef = useRef<Partial<Record<TrackId, ActiveNode>>>({});

  const ensureAudioContext = useCallback(() => {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!audioCtxRef.current) {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = isMuted ? 0 : 0.7;
      master.connect(ctx.destination);
      audioCtxRef.current = ctx;
      masterGainRef.current = master;
    }

    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }

    return audioCtxRef.current;
  }, [isMuted]);

  const stopTrack = useCallback((trackId: TrackId) => {
    const active = nodesRef.current[trackId];
    if (active) {
      try {
        active.source.stop();
        active.source.disconnect();
        active.gain.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
      delete nodesRef.current[trackId];
    }
  }, []);

  const updateTrackAudio = useCallback(
    (track: TrackConfig, level: number) => {
      if (level <= 0) {
        stopTrack(track.id);
        return;
      }

      const ctx = ensureAudioContext();
      if (!ctx || !masterGainRef.current) return;

      const normalizedGain = Math.min(1, Math.max(0, level / 100)) * 0.45;
      const existing = nodesRef.current[track.id];

      if (existing) {
        existing.gain.gain.setTargetAtTime(normalizedGain, ctx.currentTime, 0.08);
        return;
      }

      const source = ctx.createBufferSource();
      source.buffer = createNoiseBuffer(ctx, track.noiseMode);
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = track.filterType;
      filter.frequency.value = track.frequency;
      filter.Q.value = track.q;

      const gain = ctx.createGain();
      gain.gain.value = normalizedGain;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(masterGainRef.current);
      source.start();

      nodesRef.current[track.id] = { source, gain };
    },
    [ensureAudioContext, stopTrack]
  );

  useEffect(() => {
    if (masterGainRef.current && audioCtxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(isMuted ? 0 : 0.7, audioCtxRef.current.currentTime, 0.05);
    }
  }, [isMuted]);

  useEffect(() => {
    return () => {
      TRACKS.forEach((track) => stopTrack(track.id));
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
        masterGainRef.current = null;
      }
    };
  }, [stopTrack]);

  const handleVolumeChange = (track: TrackConfig, value: number) => {
    setVolumes((prev) => ({ ...prev, [track.id]: value }));
    updateTrackAudio(track, value);
  };

  const handleToggleTrack = (track: TrackConfig) => {
    const nextValue = volumes[track.id] > 0 ? 0 : 40;
    handleVolumeChange(track, nextValue);
  };

  const handleResetAll = () => {
    setVolumes({ rain: 0, cafe: 0, library: 0, fireplace: 0 });
    TRACKS.forEach((track) => stopTrack(track.id));
  };

  const anyActive = Object.values(volumes).some((v) => v > 0);

  return (
    <Card className="border border-border/80 bg-card text-card-foreground shadow-sm rounded-2xl">
      <CardHeader className={`${compact ? 'py-2.5 px-4' : 'py-3 px-5'} border-b border-border/80 flex flex-row items-center justify-between space-y-0`}>
        <CardTitle className="text-sm font-semibold text-slate-900 dark:text-slate-50 flex items-center gap-2">
          <Volume2 size={16} className="text-violet-700 dark:text-violet-300" />
          Ambient Soundscapes
        </CardTitle>
        <div className="flex items-center gap-1.5">
          {anyActive && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetAll}
              className="h-7 px-2 text-xs text-slate-600 dark:text-slate-400 hover:text-foreground"
            >
              Stop all
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsMuted((prev) => !prev)}
            aria-label={isMuted ? 'Unmute ambient sounds' : 'Mute ambient sounds'}
            className="h-8 w-8 p-0 rounded-lg border-border"
          >
            {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </Button>
        </div>
      </CardHeader>
      <CardContent className={`${compact ? 'p-3' : 'p-4'} grid grid-cols-1 sm:grid-cols-2 gap-3`}>
        {TRACKS.map((track) => {
          const Icon = track.icon;
          const level = volumes[track.id];
          const active = level > 0 && !isMuted;

          return (
            <div
              key={track.id}
              className={`rounded-xl border p-2.5 transition-colors ${
                active
                  ? 'bg-violet-500/10 border-violet-500/30'
                  : 'bg-muted/30 border-border/70'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <button
                  type="button"
                  onClick={() => handleToggleTrack(track)}
                  className="flex items-center gap-2 text-left min-w-0 flex-1"
                  aria-pressed={level > 0}
                >
                  <Icon
                    size={15}
                    className={active ? 'text-violet-700 dark:text-violet-300 shrink-0' : 'text-slate-500 dark:text-slate-400 shrink-0'}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-50 truncate">
                      {track.label}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                      {track.description}
                    </p>
                  </div>
                </button>
                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400 tabular-nums shrink-0">
                  {level}%
                </span>
              </div>
              <Slider
                value={[level]}
                min={0}
                max={100}
                step={5}
                aria-label={`${track.label} volume`}
                onValueChange={(vals) => handleVolumeChange(track, vals[0] ?? 0)}
              />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
};
