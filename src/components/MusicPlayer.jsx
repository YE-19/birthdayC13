import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import song from '../assets/song.mp3';

const SONG_NAME = 'Keep On Loving You';
const SONG_ARTIST = '';

const formatTime = (s) => {
  if (!s || isNaN(s)) return '0:00';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
};

export default function MusicPlayer() {
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  /* ── audio listeners (mount once, never unmount) ── */
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTime = () => {
      setCurrentTime(audio.currentTime);
      setProgress(audio.duration ? (audio.currentTime / audio.duration) * 100 : 0);
    };
    const onLoaded = () => setDuration(audio.duration);
    const onEnded = () => { audio.currentTime = 0; audio.play(); };

    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onLoaded);
    audio.addEventListener('ended', onEnded);

    // ① حاول تشغل على طول فور ما الكومبوننت يتحمل
    audio.play()
      .then(() => setIsPlaying(true))
      .catch(() => {
        // ② لو المتصفح رفض (autoplay policy) — unlock بأول لمسة/كليك
        const unlock = () => {
          audio.play().then(() => setIsPlaying(true)).catch(() => { });
          window.removeEventListener('click', unlock);
          window.removeEventListener('touchstart', unlock);
          window.removeEventListener('keydown', unlock);
        };
        window.addEventListener('click', unlock, { once: true });
        window.addEventListener('touchstart', unlock, { once: true });
        window.addEventListener('keydown', unlock, { once: true });
      });

    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onLoaded);
      audio.removeEventListener('ended', onEnded);
    };
  }, []);

  const togglePlay = useCallback((e) => {
    e.stopPropagation();
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) { audio.pause(); setIsPlaying(false); }
    else { audio.play().then(() => setIsPlaying(true)).catch(() => { }); }
  }, [isPlaying]);

  const handleSeek = useCallback((e) => {
    e.stopPropagation();
    const audio = audioRef.current;
    if (!audio?.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clientX = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
    audio.currentTime = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)) * audio.duration;
  }, []);

  return (
    <>
      {/* Hidden audio element — lives forever */}
      <audio ref={audioRef} src={song} preload="auto" />

      {/* ── Collapsed pill (always visible, bottom-right) ── */}
      <AnimatePresence>
        {!expanded && (
          <motion.button
            key="pill"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 18 }}
            onClick={() => setExpanded(true)}
            style={{
              position: 'fixed',
              bottom: 20,
              right: 16,
              zIndex: 9999,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: 'rgba(24,24,27,0.92)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              border: '1px solid rgba(59,130,246,0.35)',
              borderRadius: 99,
              padding: '8px 14px 8px 10px',
              cursor: 'pointer',
              boxShadow: '0 4px 24px rgba(0,0,0,0.5), 0 0 0 1px rgba(59,130,246,0.1)',
              outline: 'none',
            }}
          >
            {/* spinning note disc */}
            <motion.div
              animate={isPlaying ? { rotate: 360 } : { rotate: 0 }}
              transition={isPlaying
                ? { duration: 5, repeat: Infinity, ease: 'linear' }
                : { duration: 0.4 }}
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #60a5fa, #1d4ed8)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                boxShadow: isPlaying ? '0 0 12px rgba(59,130,246,0.6)' : 'none',
              }}
            >
              <span style={{ fontSize: 13, display: 'block', lineHeight: 1 }}>♪</span>
            </motion.div>

            {/* mini waveform bars */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 2, height: 16 }}>
              {[1, 0.5, 0.8, 0.4, 0.9].map((h, i) => (
                <motion.div
                  key={i}
                  animate={isPlaying
                    ? { scaleY: [h, 1, h * 0.4, 1, h] }
                    : { scaleY: 0.25 }}
                  transition={isPlaying
                    ? { duration: 0.7 + i * 0.1, repeat: Infinity, ease: 'easeInOut', delay: i * 0.09 }
                    : { duration: 0.3 }}
                  style={{
                    width: 3,
                    height: '100%',
                    background: 'linear-gradient(to top, #1d4ed8, #60a5fa)',
                    borderRadius: 99,
                    transformOrigin: 'center',
                  }}
                />
              ))}
            </div>
          </motion.button>
        )}
      </AnimatePresence>

      {/* ── Expanded Player Panel ── */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            key="panel"
            initial={{ y: 120, opacity: 0, scale: 0.95 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 120, opacity: 0, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 200, damping: 22 }}
            style={{
              position: 'fixed',
              bottom: 16,
              left: 12,
              right: 12,
              zIndex: 9999,
              background: 'rgba(18,18,20,0.95)',
              backdropFilter: 'blur(28px)',
              WebkitBackdropFilter: 'blur(28px)',
              border: '1px solid rgba(59,130,246,0.25)',
              borderRadius: 20,
              boxShadow: '0 8px 40px rgba(0,0,0,0.7), 0 0 0 1px rgba(59,130,246,0.08), inset 0 1px 0 rgba(255,255,255,0.04)',
              overflow: 'hidden',
            }}
          >
            {/* top blue accent line */}
            <div style={{
              width: '100%',
              height: 2,
              background: 'linear-gradient(to right, #1d4ed8, #3b82f6, #60a5fa, #3b82f6, #1d4ed8)',
            }} />

            <div style={{ padding: '14px 16px 16px' }}>

              {/* ── Row 1: Album art + info + close ── */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>

                {/* Rotating disc */}
                <motion.div
                  animate={isPlaying ? { rotate: 360 } : { rotate: 0 }}
                  transition={isPlaying
                    ? { duration: 6, repeat: Infinity, ease: 'linear' }
                    : { duration: 0.4 }}
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #172554, #1d4ed8, #60a5fa)',
                    border: '2px solid rgba(59,130,246,0.4)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    boxShadow: isPlaying
                      ? '0 0 20px rgba(59,130,246,0.5), inset 0 0 12px rgba(0,0,0,0.4)'
                      : '0 2px 10px rgba(0,0,0,0.4)',
                  }}
                >
                  <div style={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    background: 'rgba(18,18,20,0.9)',
                    border: '1.5px solid rgba(59,130,246,0.5)',
                  }} />
                </motion.div>

                {/* Song name */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{
                    margin: 0,
                    fontSize: 14,
                    fontWeight: 700,
                    color: '#93c5fd',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    direction: 'rtl',
                    textAlign: 'right',
                  }}>
                    {SONG_NAME}
                  </p>
                  <p style={{
                    margin: '2px 0 0',
                    fontSize: 11,
                    color: 'rgba(147,197,253,0.45)',
                    direction: 'rtl',
                    textAlign: 'right',
                  }}>
                    {SONG_ARTIST}
                  </p>
                </div>

                {/* Close / collapse button */}
                <motion.button
                  whileTap={{ scale: 0.85 }}
                  onClick={() => setExpanded(false)}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: '50%',
                    background: 'rgba(59,130,246,0.1)',
                    border: '1px solid rgba(59,130,246,0.2)',
                    color: 'rgba(147,197,253,0.7)',
                    fontSize: 14,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    flexShrink: 0,
                    outline: 'none',
                  }}
                >
                  ✕
                </motion.button>
              </div>

              {/* ── Progress bar ── */}
              <div
                onClick={handleSeek}
                style={{
                  width: '100%',
                  height: 5,
                  background: 'rgba(59,130,246,0.12)',
                  borderRadius: 99,
                  cursor: 'pointer',
                  marginBottom: 6,
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <motion.div
                  style={{
                    height: '100%',
                    background: 'linear-gradient(to right, #1d4ed8, #3b82f6, #93c5fd)',
                    borderRadius: 99,
                    width: `${progress}%`,
                  }}
                />
              </div>

              {/* Time stamps */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: 14,
              }}>
                <span style={{ fontSize: 10, color: 'rgba(147,197,253,0.4)', fontFamily: 'monospace' }}>
                  {formatTime(currentTime)}
                </span>
                <span style={{ fontSize: 10, color: 'rgba(147,197,253,0.4)', fontFamily: 'monospace' }}>
                  {formatTime(duration)}
                </span>
              </div>

              {/* ── Controls row ── */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 20,
              }}>

                {/* Rewind 10s */}
                <motion.button
                  whileTap={{ scale: 0.8 }}
                  onClick={(e) => { e.stopPropagation(); if (audioRef.current) audioRef.current.currentTime = Math.max(0, audioRef.current.currentTime - 10); }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'rgba(147,197,253,0.6)',
                    fontSize: 20,
                    cursor: 'pointer',
                    outline: 'none',
                    padding: 4,
                  }}
                >
                  ⏮
                </motion.button>

                {/* Play / Pause — main button */}
                <motion.button
                  whileTap={{ scale: 0.88 }}
                  whileHover={{ scale: 1.06 }}
                  onClick={togglePlay}
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontSize: 20,
                    boxShadow: '0 4px 20px rgba(59,130,246,0.5)',
                    outline: 'none',
                  }}
                >
                  {isPlaying ? '⏸' : '▶'}
                </motion.button>

                {/* Forward 10s */}
                <motion.button
                  whileTap={{ scale: 0.8 }}
                  onClick={(e) => { e.stopPropagation(); if (audioRef.current) audioRef.current.currentTime = Math.min(duration, audioRef.current.currentTime + 10); }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'rgba(147,197,253,0.6)',
                    fontSize: 20,
                    cursor: 'pointer',
                    outline: 'none',
                    padding: 4,
                  }}
                >
                  ⏭
                </motion.button>
              </div>

              {/* Waveform decoration */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 3,
                height: 20,
                marginTop: 12,
              }}>
                {[...Array(18)].map((_, i) => (
                  <motion.div
                    key={i}
                    animate={isPlaying
                      ? { scaleY: [0.2 + (i % 3) * 0.2, 1, 0.2 + (i % 3) * 0.2] }
                      : { scaleY: 0.15 }}
                    transition={isPlaying
                      ? { duration: 0.6 + (i % 5) * 0.1, repeat: Infinity, ease: 'easeInOut', delay: i * 0.04 }
                      : { duration: 0.4 }}
                    style={{
                      width: 3,
                      height: '100%',
                      background: `rgba(59,130,246,${0.15 + (i % 4) * 0.1})`,
                      borderRadius: 99,
                      transformOrigin: 'center',
                    }}
                  />
                ))}
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
