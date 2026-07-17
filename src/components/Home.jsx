import React, { useState, useEffect, useRef } from "react";
import "../assets/style/Home.css";
import p1 from '../assets/images/p1.jpg';
import p2 from '../assets/images/p2.jpg';
import p3 from '../assets/images/p3.jpg';

// Premium Gaana-themed Tracks
const CARDS_DATA = [
  {
    id: 1,
    title: "Aura 10/10",
    artist: "Meesaya Murukku 2",
    img: p1,
    theme: "silver",
    position: "left",
    specs: {
      album: "Meesaya Murukku 2",
      year: "2024",
      genre: "Tamil Hip Hop / Pop",
      format: "M4A / ALAC (Lossless)",
      bitrate: "320 kbps HD",
      sampleRate: "48.0 kHz",
      size: "8.4 MB",
      duration: "3:24",
      durationSec: 204,
      key: "F# Major",
      tempo: "92 BPM",
      lyrics: "Aura 10/10 from meesaya murukku 2...",
      frameColor: "#e5e8e8",
      blurAmount: "18px",
      radius: "12px",
    }
  },
  {
    id: 2,
    title: "Jananayagan",
    artist: "Thalapathi Kacheri",
    img: p2,
    theme: "gold",
    position: "middle",
    specs: {
      album: "Thalapathi Kacheri",
      year: "2024",
      genre: "Tamil Devotional / Kacheri",
      format: "M4A / ALAC (Lossless)",
      bitrate: "320 kbps HD",
      sampleRate: "48.0 kHz",
      size: "9.2 MB",
      duration: "2:58",
      durationSec: 178,
      key: "G Minor",
      tempo: "128 BPM",
      lyrics: "Jananayagan - thalapathi kacheri...",
      frameColor: "#ffd700",
      blurAmount: "20px",
      radius: "14px",
    }
  },
  {
    id: 3,
    title: "Thanga Poovae",
    artist: "Madaraasi",
    img: p3,
    theme: "purple",
    position: "right",
    specs: {
      album: "Madaraasi",
      year: "2024",
      genre: "Tamil Indie Folk",
      format: "M4A / ALAC (Lossless)",
      bitrate: "320 kbps HD",
      sampleRate: "48.0 kHz",
      size: "7.1 MB",
      duration: "2:45",
      durationSec: 165,
      key: "C Minor",
      tempo: "115 BPM",
      lyrics: "Thanga poovae - madaraasi...",
      frameColor: "#ba68c8",
      blurAmount: "18px",
      radius: "12px",
    }
  }
];

export default function Home() {
  const [isHovered, setIsHovered] = useState(false);
  const [activeCardId, setActiveCardId] = useState(2); // default center card active
  const [playingId, setPlayingId] = useState(null);
  const [playbackProgress, setPlaybackProgress] = useState(0);
  const [playbackTime, setPlaybackTime] = useState("0:00");
  
  // Dashboard Overrides
  const [slowMo, setSlowMo] = useState(false);
  const [customCursor, setCustomCursor] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [forceOpen, setForceOpen] = useState(false);

  // 3D Parallax Tilt states
  const [tilt, setTilt] = useState({ x: 15, y: -12 });
  
  // Cursor Position with Physics (Inertia)
  const cursorRef = useRef(null);
  const mousePos = useRef({ x: 0, y: 0 });
  const cursorInertia = useRef({ x: 0, y: 0 });
  const [cursorHovered, setCursorHovered] = useState(false);

  // Scene & Audio refs
  const sceneRef = useRef(null);
  const progressIntervalRef = useRef(null);
  const audioCtxRef = useRef(null);
  const synthIntervalRef = useRef(null);

  // Enable/Disable Slow Motion in stylesheet custom variable
  useEffect(() => {
    document.documentElement.style.setProperty(
      "--transition-speed",
      slowMo ? "2.5s" : "0.6s"
    );
  }, [slowMo]);

  // Track Mouse Movement globally for Custom Cursor
  useEffect(() => {
    const handleMouseMove = (e) => {
      mousePos.current.x = e.clientX;
      mousePos.current.y = e.clientY;
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  // Custom Cursor Spring Inertia loop
  useEffect(() => {
    let animId;
    const updateCursor = () => {
      // Linear interpolation for smooth trailing physics
      cursorInertia.current.x += (mousePos.current.x - cursorInertia.current.x) * 0.14;
      cursorInertia.current.y += (mousePos.current.y - cursorInertia.current.y) * 0.14;

      if (cursorRef.current && customCursor) {
        cursorRef.current.style.left = `${cursorInertia.current.x}px`;
        cursorRef.current.style.top = `${cursorInertia.current.y}px`;
      }
      animId = requestAnimationFrame(updateCursor);
    };
    animId = requestAnimationFrame(updateCursor);
    return () => cancelAnimationFrame(animId);
  }, [customCursor]);

  // Bind Cursor Hover behaviors on interactive items
  useEffect(() => {
    const attachHoverHandlers = () => {
      const interactives = document.querySelectorAll(
        ".dashboard-btn, .switch-slider, .play-circle-btn, .music-card-outer, .folder-container"
      );
      interactives.forEach((el) => {
        el.addEventListener("mouseenter", () => setCursorHovered(true));
        el.addEventListener("mouseleave", () => setCursorHovered(false));
      });
    };

    // Reattach when React components update/mount
    attachHoverHandlers();
    
    // Clean up
    return () => {
      const interactives = document.querySelectorAll(
        ".dashboard-btn, .switch-slider, .play-circle-btn, .music-card-outer, .folder-container"
      );
      interactives.forEach((el) => {
        el.removeEventListener("mouseenter", () => setCursorHovered(true));
        el.removeEventListener("mouseleave", () => setCursorHovered(false));
      });
    };
  }, [activeCardId, playingId, customCursor]);

  // Auto Rotate Loop
  useEffect(() => {
    if (!autoRotate) return;
    let animId;
    let angle = 0;
    const rotateLoop = () => {
      angle += 0.015;
      // Oscillate rotateX and rotateY slightly over time
      const rotX = Math.sin(angle) * 8 + 12; // 4 to 20 deg
      const rotY = Math.cos(angle) * 10 - 8; // -18 to 2 deg
      setTilt({ x: rotX, y: rotY });
      animId = requestAnimationFrame(rotateLoop);
    };
    animId = requestAnimationFrame(rotateLoop);
    return () => cancelAnimationFrame(animId);
  }, [autoRotate]);

  // Handle Manual Scene Mouse Parallax
  const handleSceneMouseMove = (e) => {
    if (autoRotate || !sceneRef.current) return;
    const rect = sceneRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    
    // Calculate rotation limits (-25 to 25 degrees)
    const rotX = -(y / (rect.height / 2)) * 25 + 5; // adding small baseline offset
    const rotY = (x / (rect.width / 2)) * 25 - 5;
    setTilt({ x: rotX, y: rotY });
  };

  const handleSceneMouseLeave = () => {
    if (autoRotate) return;
    setTilt({ x: 15, y: -12 }); // Reset to original angle
  };

  // Synthesizer Audio Preview Generator using Web Audio API
  const playSynthesizedMelody = (cardId) => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      const audioCtx = audioCtxRef.current;
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }

      // Stop previous intervals
      if (synthIntervalRef.current) {
        clearInterval(synthIntervalRef.current);
      }

      let melody = [];
      let speed = 120;
      let waveType = "sine";

      // Design unique audio loops for each song card
      if (cardId === 1) { // Apna Bana Le - Soft Ambient Piano
        melody = [261.63, 329.63, 392.00, 523.25, 493.88, 392.00, 329.63, 261.63]; // C-E-G-C-B-G-E-C
        speed = 100;
        waveType = "sine";
      } else if (cardId === 2) { // Illuminati - Aavesham High-Energy Synth Bass
        melody = [110.00, 110.00, 130.81, 146.83, 110.00, 164.81, 146.83, 130.81]; // A-A-C-D-A-E-D-C
        speed = 128;
        waveType = "sawtooth";
      } else if (cardId === 3) { // Tauba Tauba - Punjabi Hip Hop Groove
        melody = [220.00, 220.00, 261.63, 293.66, 261.63, 329.63, 220.00, 293.66]; // A3-A3-C4-D4-C4-E4-A3-D4
        speed = 115;
        waveType = "triangle";
      }

      let step = 0;
      const stepDuration = (60 / speed) * 1000 / 2; // eighth notes

      const triggerSynthNote = () => {
        if (!audioCtx || audioCtx.state === "suspended") return;
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        osc.type = waveType;
        osc.frequency.setValueAtTime(melody[step % melody.length], audioCtx.currentTime);
        
        // Custom envelope for pluck sound
        gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);

        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        osc.start();
        osc.stop(audioCtx.currentTime + 0.4);

        step++;
      };

      // Trigger first note instantly
      triggerSynthNote();
      synthIntervalRef.current = setInterval(triggerSynthNote, stepDuration);

    } catch (e) {
      console.warn("Web Audio API is not supported or blocked by browser policies.", e);
    }
  };

  const stopSynthesizedMelody = () => {
    if (synthIntervalRef.current) {
      clearInterval(synthIntervalRef.current);
      synthIntervalRef.current = null;
    }
  };

  // Refactored playback trigger
  const triggerPlayback = (card) => {
    setPlayingId(card.id);
    setActiveCardId(card.id);
    setPlaybackProgress(0);
    setPlaybackTime("0:00");
    playSynthesizedMelody(card.id);

    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }

    let elapsed = 0;
    progressIntervalRef.current = setInterval(() => {
      elapsed += 1;
      const progress = (elapsed / card.specs.durationSec) * 100;
      
      if (elapsed >= card.specs.durationSec) {
        clearInterval(progressIntervalRef.current);
        setPlayingId(null);
        setPlaybackProgress(0);
        setPlaybackTime("0:00");
        stopSynthesizedMelody();
      } else {
        setPlaybackProgress(progress);
        const mins = Math.floor(elapsed / 60);
        const secs = elapsed % 60;
        setPlaybackTime(`${mins}:${secs < 10 ? "0" : ""}${secs}`);
      }
    }, 1000);
  };

  // Playback Tick Timer
  const handlePlayToggle = (e, card) => {
    if (e) e.stopPropagation(); // Avoid triggering card or folder hover clicks
    
    // Toggle Pause
    if (playingId === card.id) {
      setPlayingId(null);
      stopSynthesizedMelody();
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
      return;
    }

    // Toggle Play
    triggerPlayback(card);
  };

  // Skip to previous track
  const handlePrev = (e, currentCardId) => {
    if (e) e.stopPropagation();
    const currentIndex = CARDS_DATA.findIndex((c) => c.id === currentCardId);
    const prevIndex = (currentIndex - 1 + CARDS_DATA.length) % CARDS_DATA.length;
    const prevCard = CARDS_DATA[prevIndex];
    
    if (playingId !== null) {
      triggerPlayback(prevCard);
    } else {
      setActiveCardId(prevCard.id);
    }
  };

  // Skip to next track
  const handleNext = (e, currentCardId) => {
    if (e) e.stopPropagation();
    const currentIndex = CARDS_DATA.findIndex((c) => c.id === currentCardId);
    const nextIndex = (currentIndex + 1) % CARDS_DATA.length;
    const nextCard = CARDS_DATA[nextIndex];

    if (playingId !== null) {
      triggerPlayback(nextCard);
    } else {
      setActiveCardId(nextCard.id);
    }
  };

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
      if (synthIntervalRef.current) clearInterval(synthIntervalRef.current);
      if (audioCtxRef.current) audioCtxRef.current.close();
    };
  }, []);

  const activeCard = CARDS_DATA.find((c) => c.id === activeCardId) || CARDS_DATA[1];
  const isOpenState = isHovered || forceOpen;

  return (
    <div className={`page-container ${customCursor ? "hide-system-cursor" : ""}`}>
      {/* Dynamic 2D Music-like Neon Cursor */}
      {customCursor && (
        <div className="custom-cursor-layer">
          <div
            ref={cursorRef}
            className={`custom-cursor-pointer ${cursorHovered ? "cursor-hovered" : ""}`}
          >
            <svg viewBox="0 0 24 24" className="music-cursor-svg">
              <path d="M17 3H8v11.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V8h9v5.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V3z" />
            </svg>
          </div>
        </div>
      )}

      {/* Header section */}
      <header className="header-section">
        <h1 className="title-gaana">
          <span className="title-g">g</span>aana
        </h1>
      </header>

      {/* Three-column Dashboard Grid Layout */}
      <main className="app-grid">
        
        {/* Left Column: Track Media HUD */}
        <section className="specs-panel">
          <div className="specs-card-flipper">
            
            {/* Front Side: Product Card Album Cover */}
            <div className="specs-card-front">
              <div className="product-art-wrapper">
                <img className="product-album-art" src={activeCard.img} alt={activeCard.title} />
              </div>
              <h2 className="front-card-title">Track Media</h2>
              <p className="front-card-hint">Hover to Reveal Info</p>
            </div>

            {/* Back Side: Track Metadata */}
            <div className="specs-card-back">
              <h2 className="specs-title">Track Media</h2>
              <div className="specs-section">
                <h3 className="specs-sec-title">Track Metadata</h3>
                <div className="specs-grid">
                  <span className="specs-label">Title</span>
                  <span className="specs-value active-song-glow">{activeCard.title}</span>

                  <span className="specs-label">Artist</span>
                  <span className="specs-value">{activeCard.artist}</span>

                  <span className="specs-label">Album</span>
                  <span className="specs-value">{activeCard.specs.album} ({activeCard.specs.year})</span>

                  <span className="specs-label">Genre</span>
                  <span className="specs-value">{activeCard.specs.genre}</span>
                </div>
              </div>
            </div>

          </div>
        </section>

        {/* Center Column: 3D Stage Canvas */}
        <section className="scene-container">
          <div
            ref={sceneRef}
            className="scene-wrapper"
            onMouseMove={handleSceneMouseMove}
            onMouseLeave={handleSceneMouseLeave}
            onMouseEnter={() => setIsHovered(true)}
          >
            {/* Pulsing Back Glow */}
            <div className="glow-backdrop" />

            {/* Folder Stage Container */}
            <div
              className={`folder-container ${isOpenState ? "is-open" : ""}`}
              onMouseLeave={() => {
                if (!forceOpen) setIsHovered(false);
              }}
              style={{
                transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`
              }}
            >
              {/* Back Flap Layer */}
              <div className="folder-side back-flap-face">
                <span className="gaana-brand">gaana</span>
              </div>

              {/* Music Card Stack (Fanned out inside the folder) */}
              <div className="card-stack-layer">
                {CARDS_DATA.map((card) => {
                  const isPlaying = playingId === card.id;
                  const isActive = activeCardId === card.id;
                  
                  return (
                    <div
                      key={card.id}
                      className={`music-card-outer card-pos-${card.position} card-${card.theme} ${
                        isPlaying ? "card-playing" : ""
                      }`}
                      style={{
                        zIndex: isActive ? 12 : undefined
                      }}
                      onMouseEnter={(e) => {
                        e.stopPropagation();
                        setActiveCardId(card.id);
                      }}
                    >
                      <div className="music-card-inner">
                        {/* Spinning Vinyl Record Disc */}
                        <div className="card-artwork-box">
                          <div className={`folder-vinyl-disc ${isPlaying ? "vinyl-spinning" : ""}`}>
                            <div className="folder-vinyl-hole" style={{ backgroundColor: card.specs.frameColor }} />
                          </div>
                        </div>

                        {/* Song details & playback buttons */}
                        <div className="card-details-box">
                          <div className="card-song-info">
                            <h3 className="card-meta-title">{card.title}</h3>
                            <p className="card-meta-length">{card.specs.duration}</p>
                          </div>

                          <div className="card-library-controls">
                            {/* Previous Track button */}
                            <button
                              className="library-btn"
                              onClick={(e) => handlePrev(e, card.id)}
                              title="Previous Song"
                            >
                              <svg viewBox="0 0 24 24" className="library-icon">
                                <path d="M6 6h2v12H6zm3.5 6L18 18V6z" />
                              </svg>
                            </button>

                            {/* Play / Pause button */}
                            <button
                              className="library-btn play-pause-btn"
                              onClick={(e) => handlePlayToggle(e, card)}
                              title={isPlaying ? "Pause" : "Play"}
                            >
                              {isPlaying ? (
                                <svg viewBox="0 0 24 24" className="library-icon">
                                  <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                                </svg>
                              ) : (
                                <svg viewBox="0 0 24 24" className="library-icon">
                                  <path d="M8 5v14l11-7z" />
                                </svg>
                              )}
                            </button>

                            {/* Next Track button */}
                            <button
                              className="library-btn"
                              onClick={(e) => handleNext(e, card.id)}
                              title="Next Song"
                            >
                              <svg viewBox="0 0 24 24" className="library-icon">
                                <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
                              </svg>
                            </button>
                          </div>
                        </div>

                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Front Frosted Glass Flap Layer */}
              <div className="folder-side front-glass-face">
                {/* Diagonal sweep glow */}
                <div className="glass-shine" />

                {/* Badge Label */}
                <div className="folder-badge">
                  <svg className="gaana-logo-svg" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2.5" fill="none" />
                    <polygon points="10,8 16,12 10,16" />
                  </svg>
                  <span className="gaana-logo-text">gaana</span>
                </div>
              </div>
            </div>

          </div>
        </section>

        {/* Right Column: Audio Profile HUD */}
        <section className="specs-panel">
          <div className="specs-card-flipper">
            
            {/* Front Side: Glowing Audio Engine Visuals */}
            <div className="specs-card-front">
              <div className="audio-engine-glow-wrapper">
                <svg className={`engine-logo-svg ${playingId !== null ? "engine-playing" : ""}`} viewBox="0 0 24 24">
                  <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
                </svg>
                <div className={`front-wave-visualizer ${playingId !== null ? "engine-playing" : ""}`}>
                  <span className="front-wave-bar" />
                  <span className="front-wave-bar" />
                  <span className="front-wave-bar" />
                  <span className="front-wave-bar" />
                  <span className="front-wave-bar" />
                </div>
              </div>
              <h2 className="front-card-title">Audio Profile</h2>
              <p className="front-card-hint">Hover to Reveal Specs</p>
            </div>

            {/* Back Side: Specs Details & Equalizer */}
            <div className="specs-card-back">
              <h2 className="specs-title">Audio Profile</h2>
              
              <div className="specs-section">
                <h3 className="specs-sec-title">Sound Profile</h3>
                <div className="specs-grid">
                  <span className="specs-label">File Format</span>
                  <span className="specs-value">{activeCard.specs.format}</span>

                  <span className="specs-label">Bitrate</span>
                  <span className="specs-value">{activeCard.specs.bitrate}</span>

                  <span className="specs-label">Sample Rate</span>
                  <span className="specs-value">{activeCard.specs.sampleRate}</span>

                  <span className="specs-label">File Size</span>
                  <span className="specs-value">{activeCard.specs.size}</span>

                  <span className="specs-label">Key / Tempo</span>
                  <span className="specs-value">{activeCard.specs.key} / {activeCard.specs.tempo}</span>
                </div>
              </div>

             
            </div>

          </div>
        </section>

      </main>

     
    </div>
  );
}
