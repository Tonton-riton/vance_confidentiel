import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  RotateCcw,
  RotateCw,
  Download,
  Monitor,
  Eye,
  EyeOff,
  ExternalLink,
  AlertTriangle,
  Radio,
} from 'lucide-react'
import {
  formatDuration,
  formatTimecode,
  parseExternalVideoUrl,
} from '../lib/formatters'
import type { SiteProfile, VideoRecord } from '../types/archive'

interface TacticalVideoPlayerProps {
  video: VideoRecord
  profile: SiteProfile
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2]

export function TacticalVideoPlayer({
  video,
  profile,
}: TacticalVideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const [showHud, setShowHud] = useState(video.showHudDefault)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(video.durationSeconds || 45)
  const [bufferedEnd, setBufferedEnd] = useState(0)
  const [volume, setVolume] = useState(1)
  const [isMuted, setIsMuted] = useState(false)
  const [speedIdx, setSpeedIdx] = useState(2) // 1x
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [controlsVisible, setControlsVisible] = useState(true)
  const [mediaError, setMediaError] = useState<string | null>(null)
  const hideTimerRef = useRef<number | null>(null)
  const simTimeRef = useRef(0)

  const externalParsed = useMemo(() => {
    if (video.sourceType !== 'external') return null
    return parseExternalVideoUrl(video.videoUrl)
  }, [video.sourceType, video.videoUrl])

  const isEmbed = externalParsed?.kind === 'embed'
  const isDemo = video.sourceType === 'demo'

  const revealControls = useCallback(() => {
    setControlsVisible(true)
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current)
    }
    if (isPlaying) {
      hideTimerRef.current = window.setTimeout(() => {
        setControlsVisible(false)
      }, 2800)
    }
  }, [isPlaying])

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current)
    }
  }, [])

  // Track fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  // Demo mode live procedural bodycam / CCTV / briefing canvas feed
  useEffect(() => {
    if (!isDemo) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    let lastTs = performance.now()

    const drawFrame = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.1)
      lastTs = now

      if (isPlaying) {
        simTimeRef.current += dt * SPEEDS[speedIdx]
        if (simTimeRef.current >= duration) {
          simTimeRef.current = 0
        }
        setCurrentTime(simTimeRef.current)
      }

      const simTime = simTimeRef.current

      const w = canvas.width
      const h = canvas.height
      const scene = video.demoScene || 'bodycam-docks'

      // Background tone per scene
      const bg =
        scene === 'cctv-garage'
          ? '#071018'
          : scene === 'briefing-ops'
            ? '#071310'
            : '#100E09'
      const accent =
        scene === 'cctv-garage'
          ? '#38BDF8'
          : scene === 'briefing-ops'
            ? '#34D399'
            : '#E5A93C'

      ctx.fillStyle = bg
      ctx.fillRect(0, 0, w, h)

      // Subtle atmospheric radial spotlight moving slowly
      const swayX = w * 0.5 + Math.sin(simTime * 0.7) * 90
      const swayY = h * 0.48 + Math.cos(simTime * 0.45) * 35
      const grad = ctx.createRadialGradient(swayX, swayY, 20, swayX, swayY, w * 0.58)
      grad.addColorStop(0, `${accent}26`)
      grad.addColorStop(1, 'rgba(0,0,0,0.85)')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, w, h)

      // Fine grid
      ctx.strokeStyle = `${accent}16`
      ctx.lineWidth = 1
      for (let x = 0; x < w; x += 48) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, h)
        ctx.stroke()
      }
      for (let y = 0; y < h; y += 48) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
        ctx.stroke()
      }

      if (scene === 'briefing-ops') {
        // Animated encrypted voice waveform
        const bars = 46
        const barW = 8
        const gap = 7
        const totalW = bars * (barW + gap)
        const startX = (w - totalW) / 2
        ctx.fillStyle = accent
        for (let i = 0; i < bars; i++) {
          const wave =
            Math.abs(Math.sin(simTime * 4.2 + i * 0.42)) *
              Math.abs(Math.cos(simTime * 1.9 - i * 0.17)) +
            0.12
          const bh = Math.max(10, wave * 150)
          ctx.globalAlpha = 0.35 + wave * 0.55
          ctx.fillRect(startX + i * (barW + gap), h / 2 - bh / 2, barW, bh)
        }
        ctx.globalAlpha = 1
      } else if (scene === 'cctv-garage') {
        // Simulated CCTV multi-zone tracking boxes
        ctx.strokeStyle = `${accent}66`
        ctx.lineWidth = 1.5
        const targetX = w * 0.25 + ((simTime * 28) % (w * 0.45))
        const targetY = h * 0.45 + Math.sin(simTime * 1.1) * 22
        ctx.strokeRect(targetX, targetY, 130, 86)
        ctx.fillStyle = `${accent}cc`
        ctx.font = '12px "JetBrains Mono", monospace'
        ctx.fillText('OBJ-04 // TRACKING', targetX + 6, targetY - 8)

        // Perspective garage lanes
        ctx.strokeStyle = `${accent}22`
        ctx.beginPath()
        ctx.moveTo(w * 0.1, h)
        ctx.lineTo(w * 0.44, h * 0.38)
        ctx.moveTo(w * 0.9, h)
        ctx.lineTo(w * 0.56, h * 0.38)
        ctx.stroke()
      } else {
        // Bodycam optic reticle & slight walking bob
        const bobX = w / 2 + Math.sin(simTime * 1.6) * 14
        const bobY = h / 2 + Math.abs(Math.sin(simTime * 3.2)) * 8
        ctx.strokeStyle = `${accent}55`
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(bobX, bobY, 74, 0, Math.PI * 2)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(bobX - 110, bobY)
        ctx.lineTo(bobX - 42, bobY)
        ctx.moveTo(bobX + 42, bobY)
        ctx.lineTo(bobX + 110, bobY)
        ctx.moveTo(bobX, bobY - 110)
        ctx.lineTo(bobX, bobY - 42)
        ctx.moveTo(bobX, bobY + 42)
        ctx.lineTo(bobX, bobY + 110)
        ctx.stroke()
      }

      // Subtle moving scan beam
      const beamY = ((simTime * 95) % (h + 80)) - 40
      const beamGrad = ctx.createLinearGradient(0, beamY - 24, 0, beamY + 24)
      beamGrad.addColorStop(0, 'transparent')
      beamGrad.addColorStop(0.5, `${accent}1A`)
      beamGrad.addColorStop(1, 'transparent')
      ctx.fillStyle = beamGrad
      ctx.fillRect(0, beamY - 24, w, 48)

      // Subtle vignette
      const vig = ctx.createRadialGradient(w / 2, h / 2, w * 0.28, w / 2, h / 2, w * 0.65)
      vig.addColorStop(0, 'transparent')
      vig.addColorStop(1, 'rgba(0,0,0,0.68)')
      ctx.fillStyle = vig
      ctx.fillRect(0, 0, w, h)

      rafId = requestAnimationFrame(drawFrame)
    }

    rafId = requestAnimationFrame(drawFrame)
    return () => cancelAnimationFrame(rafId)
  }, [isDemo, isPlaying, speedIdx, duration, video.demoScene])

  const togglePlay = useCallback(() => {
    if (isDemo) {
      setIsPlaying((prev) => !prev)
      return
    }
    const el = videoRef.current
    if (!el) return
    if (el.paused) {
      el.play().catch(() => {})
    } else {
      el.pause()
    }
  }, [isDemo])

  const seekTo = useCallback(
    (time: number) => {
      const clamped = Math.max(0, Math.min(duration || 0, time))
      if (isDemo) {
        simTimeRef.current = clamped
        setCurrentTime(clamped)
        return
      }
      const el = videoRef.current
      if (!el) return
      el.currentTime = clamped
      setCurrentTime(clamped)
    },
    [duration, isDemo],
  )

  const skipBy = useCallback(
    (delta: number) => {
      seekTo(currentTime + delta)
    },
    [currentTime, seekTo],
  )

  const toggleMute = useCallback(() => {
    const el = videoRef.current
    if (el) {
      el.muted = !el.muted
      setIsMuted(el.muted)
    } else {
      setIsMuted((prev) => !prev)
    }
  }, [])

  const handleVolumeChange = (val: number) => {
    setVolume(val)
    const el = videoRef.current
    if (el) {
      el.volume = val
      el.muted = val === 0
      setIsMuted(val === 0)
    }
  }

  const cycleSpeed = () => {
    const nextIdx = (speedIdx + 1) % SPEEDS.length
    setSpeedIdx(nextIdx)
    if (videoRef.current) {
      videoRef.current.playbackRate = SPEEDS[nextIdx]
    }
  }

  const toggleFullscreen = useCallback(async () => {
    const container = containerRef.current
    if (!container) return
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else {
        await container.requestFullscreen()
      }
    } catch {
      // ignore
    }
  }, [])

  const togglePiP = async () => {
    const el = videoRef.current
    if (!el || !('pictureInPictureEnabled' in document)) return
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture()
      } else {
        await el.requestPictureInPicture()
      }
    } catch {
      // ignore
    }
  }

  // Keyboard shortcuts for native & demo players
  useEffect(() => {
    if (isEmbed) return
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

      if (e.code === 'Space' || e.key.toLowerCase() === 'k') {
        e.preventDefault()
        togglePlay()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        skipBy(-5)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        skipBy(5)
      } else if (e.key.toLowerCase() === 'j') {
        skipBy(-10)
      } else if (e.key.toLowerCase() === 'l') {
        skipBy(10)
      } else if (e.key.toLowerCase() === 'm') {
        toggleMute()
      } else if (e.key.toLowerCase() === 'f') {
        toggleFullscreen()
      } else if (e.key.toLowerCase() === 'h') {
        setShowHud((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isEmbed, togglePlay, skipBy, toggleMute, toggleFullscreen])

  // Render external embedded iframe player
  if (isEmbed && externalParsed) {
    return (
      <div
        ref={containerRef}
        className="tactical-corners relative overflow-hidden rounded-xl border border-white/12 bg-black shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 bg-[#0D1017] px-4 py-2 font-mono text-[11px]">
          <div className="flex items-center gap-2 text-slate-300">
            <span className="animate-rec-pulse h-2 w-2 rounded-full bg-red-500" />
            <span className="font-semibold text-[#F5C056]">{video.caseCode}</span>
            <span className="hidden text-slate-500 sm:inline">//</span>
            <span className="hidden text-slate-400 sm:inline">
              FLUX EXTERNE : {externalParsed.provider}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowHud((prev) => !prev)}
              className="inline-flex items-center gap-1 text-slate-400 transition hover:text-[#F5C056]"
            >
              {showHud ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              <span>HUD</span>
            </button>
            <a
              href={video.videoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-slate-400 transition hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Source</span>
            </a>
          </div>
        </div>

        <div className="relative aspect-video w-full bg-black">
          <iframe
            src={externalParsed.url}
            title={video.title}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
          />
          {showHud && (
            <div className="pointer-events-none absolute top-3 right-3 left-3 flex items-center justify-between font-mono text-[10px] tracking-widest text-white/80 drop-shadow">
              <span className="rounded bg-black/60 px-2 py-0.5 backdrop-blur-xs">
                {profile.characterName} // {video.caseCode}
              </span>
              {video.rpDate && (
                <span className="rounded bg-black/60 px-2 py-0.5 backdrop-blur-xs">
                  {video.rpDate}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    )
  }

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0
  const bufferedPct = duration > 0 ? Math.min(100, (bufferedEnd / duration) * 100) : 0

  return (
    <div
      ref={containerRef}
      onMouseMove={revealControls}
      onMouseLeave={() => {
        if (isPlaying) setControlsVisible(false)
      }}
      className="tactical-corners group relative overflow-hidden rounded-xl border border-white/12 bg-black shadow-2xl select-none"
    >
      <div className="relative aspect-video w-full bg-black">
        {isDemo ? (
          <canvas
            ref={canvasRef}
            width={1280}
            height={720}
            onClick={togglePlay}
            onDoubleClick={toggleFullscreen}
            className="h-full w-full cursor-pointer object-cover"
          />
        ) : (
          <video
            ref={videoRef}
            src={video.videoUrl}
            poster={video.thumbnailUrl || undefined}
            playsInline
            preload="metadata"
            onClick={togglePlay}
            onDoubleClick={toggleFullscreen}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => setIsPlaying(false)}
            onLoadedMetadata={(e) => {
              const el = e.currentTarget
              if (Number.isFinite(el.duration) && el.duration > 0) {
                setDuration(el.duration)
              }
            }}
            onTimeUpdate={(e) => {
              const el = e.currentTarget
              setCurrentTime(el.currentTime)
              if (el.buffered.length > 0) {
                setBufferedEnd(el.buffered.end(el.buffered.length - 1))
              }
            }}
            onError={() => {
              setMediaError(
                'Impossible de lire ce flux vidéo dans le navigateur. Vérifiez le format (.mp4 / .webm) ou la validité du lien.',
              )
            }}
            className="h-full w-full cursor-pointer object-contain bg-black"
          />
        )}

        {/* Scanlines when HUD active */}
        {showHud && (
          <div className="scanlines pointer-events-none absolute inset-0 opacity-20" />
        )}

        {/* Bodycam / Surveillance HUD Overlay */}
        {showHud && !mediaError && (
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 sm:p-5">
            {/* Top HUD Row */}
            <div className="flex items-start justify-between gap-3 font-mono text-[10px] tracking-widest uppercase sm:text-xs">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 rounded bg-black/55 px-2.5 py-1 text-white backdrop-blur-xs">
                  <span
                    className={`h-2 w-2 rounded-full bg-red-500 ${
                      isPlaying ? 'animate-rec-pulse' : 'opacity-60'
                    }`}
                  />
                  <span className="font-bold text-red-400">
                    {isPlaying ? 'PLAYBACK' : 'STANDBY'}
                  </span>
                  <span className="text-white/40">|</span>
                  <span className="text-[#F5C056]">{video.caseCode}</span>
                </div>
                {video.location && (
                  <div className="w-fit rounded bg-black/45 px-2 py-0.5 text-[10px] text-slate-200">
                    LOC: {video.location}
                  </div>
                )}
              </div>

              <div className="text-right space-y-1">
                <div className="rounded bg-black/55 px-2.5 py-1 text-white backdrop-blur-xs">
                  {video.rpDate || profile.characterName}
                </div>
                <div className="ml-auto w-fit rounded bg-black/45 px-2 py-0.5 text-[10px] text-[#E5A93C]">
                  TC {formatTimecode(currentTime)}
                </div>
              </div>
            </div>

            {/* Demo Mode Subtle Notice */}
            {isDemo && (
              <div className="mx-auto mb-12 inline-flex items-center gap-2 rounded-full border border-[#E5A93C]/35 bg-black/70 px-3.5 py-1 font-mono text-[10px] tracking-wider text-amber-200 backdrop-blur-sm">
                <Radio className="h-3 w-3 text-[#E5A93C]" />
                <span>
                  APERÇU DÉMO — Uploadez vos vraies vidéos depuis l&apos;espace Admin
                </span>
              </div>
            )}
          </div>
        )}

        {/* Center Big Play Button when paused */}
        {!isPlaying && !mediaError && (
          <button
            type="button"
            onClick={togglePlay}
            aria-label="Lire la vidéo"
            className="absolute inset-0 m-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#E5A93C] bg-black/75 text-[#F5C056] shadow-[0_0_35px_rgba(229,169,60,0.45)] backdrop-blur-sm transition hover:scale-105 hover:bg-[#E5A93C] hover:text-black sm:h-20 sm:w-20"
          >
            <Play className="ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8" />
          </button>
        )}

        {/* Error fallback */}
        {mediaError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0D0F14]/95 p-6 text-center">
            <AlertTriangle className="h-10 w-10 text-red-400" />
            <p className="max-w-md text-sm text-slate-200">{mediaError}</p>
            <a
              href={video.videoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-xs text-slate-200 hover:border-[#E5A93C]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Ouvrir le lien directement
            </a>
          </div>
        )}

        {/* Bottom Custom Control Bar */}
        {!mediaError && (
          <div
            className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/75 to-transparent px-3 pt-10 pb-3 transition-opacity duration-200 sm:px-4 ${
              !isPlaying || controlsVisible
                ? 'opacity-100'
                : 'pointer-events-none opacity-0'
            }`}
          >
            {/* Seek Bar */}
            <div className="group/seek relative mb-2.5 flex h-4 items-center">
              <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/15 transition-all group-hover/seek:h-2">
                <div
                  className="absolute inset-y-0 left-0 bg-white/25"
                  style={{ width: `${bufferedPct}%` }}
                />
                <div
                  className="absolute inset-y-0 left-0 bg-[#E5A93C]"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={duration || 1}
                step={0.1}
                value={currentTime}
                onChange={(e) => seekTo(parseFloat(e.target.value))}
                aria-label="Position de lecture"
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </div>

            {/* Control Buttons Row */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* Left cluster */}
              <div className="flex items-center gap-1.5 sm:gap-2.5">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="flex h-8 w-8 items-center justify-center rounded bg-[#E5A93C]/15 text-[#F5C056] transition hover:bg-[#E5A93C] hover:text-black"
                  title={isPlaying ? 'Pause (Espace)' : 'Lecture (Espace)'}
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="ml-0.5 h-4 w-4 fill-current" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => skipBy(-10)}
                  className="hidden h-8 w-8 items-center justify-center rounded text-slate-300 transition hover:bg-white/10 hover:text-white sm:flex"
                  title="Reculer de 10s (J)"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => skipBy(10)}
                  className="hidden h-8 w-8 items-center justify-center rounded text-slate-300 transition hover:bg-white/10 hover:text-white sm:flex"
                  title="Avancer de 10s (L)"
                >
                  <RotateCw className="h-4 w-4" />
                </button>

                {!isDemo && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={toggleMute}
                      className="flex h-8 w-8 items-center justify-center rounded text-slate-300 transition hover:bg-white/10 hover:text-white"
                      title="Couper / Activer le son (M)"
                    >
                      {isMuted || volume === 0 ? (
                        <VolumeX className="h-4 w-4 text-red-400" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={isMuted ? 0 : volume}
                      onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                      aria-label="Volume"
                      className="tactical-range hidden w-16 sm:block"
                    />
                  </div>
                )}

                <span className="ml-1 font-mono text-[11px] text-slate-300">
                  <span className="text-white">{formatDuration(currentTime)}</span>
                  <span className="mx-1 text-slate-500">/</span>
                  <span>{formatDuration(duration)}</span>
                </span>
              </div>

              {/* Right cluster */}
              <div className="flex items-center gap-1 sm:gap-1.5">
                <button
                  type="button"
                  onClick={cycleSpeed}
                  className="rounded border border-white/12 bg-white/[0.04] px-2 py-1 font-mono text-[11px] text-slate-200 transition hover:border-[#E5A93C]/60 hover:text-[#F5C056]"
                  title="Vitesse de lecture"
                >
                  {SPEEDS[speedIdx]}x
                </button>

                <button
                  type="button"
                  onClick={() => setShowHud((prev) => !prev)}
                  className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-[11px] transition ${
                    showHud
                      ? 'border-[#E5A93C]/50 bg-[#E5A93C]/15 text-[#F5C056]'
                      : 'border-white/12 bg-white/[0.04] text-slate-400 hover:text-white'
                  }`}
                  title="Afficher / Masquer le HUD Bodycam (H)"
                >
                  {showHud ? (
                    <Eye className="h-3 w-3" />
                  ) : (
                    <EyeOff className="h-3 w-3" />
                  )}
                  <span>HUD</span>
                </button>

                {video.allowDownload && !isDemo && (
                  <a
                    href={video.videoUrl}
                    download={`${video.caseCode}-${video.title}.mp4`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-8 w-8 items-center justify-center rounded text-slate-300 transition hover:bg-white/10 hover:text-[#F5C056]"
                    title="Télécharger la vidéo"
                  >
                    <Download className="h-4 w-4" />
                  </a>
                )}

                {!isDemo && 'pictureInPictureEnabled' in document && (
                  <button
                    type="button"
                    onClick={togglePiP}
                    className="hidden h-8 w-8 items-center justify-center rounded text-slate-300 transition hover:bg-white/10 hover:text-white sm:flex"
                    title="Image dans l'image (PiP)"
                  >
                    <Monitor className="h-4 w-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="flex h-8 w-8 items-center justify-center rounded text-slate-300 transition hover:bg-white/10 hover:text-white"
                  title="Plein écran (F)"
                >
                  {isFullscreen ? (
                    <Minimize className="h-4 w-4" />
                  ) : (
                    <Maximize className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
