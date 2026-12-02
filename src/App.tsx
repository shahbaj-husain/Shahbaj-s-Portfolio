/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Github, Linkedin, Mail } from 'lucide-react';
import { Valley } from './valley/ValleyEngine';
import { audioStore } from './valley/ValleyAudio';
import {
  StudioOverlayModal,
  type StudioSection,
} from './components/StudioOverlayModal';
import { PROFILE } from './data/portfolioData';

export default function App() {
  const valleyContainerRef = useRef<HTMLDivElement | null>(null);
  const valleyInstanceRef = useRef<Valley | null>(null);

  const [loaded, setLoaded] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [soundPlaying, setSoundPlaying] = useState(false);
  const [activeSection, setActiveSection] = useState<StudioSection>(null);

  useEffect(() => {
    const container = valleyContainerRef.current;
    if (!container) return;

    let introShown = false;
    const valley = new Valley(
      container,
      () => setLoaded(true),
      () => {
        if (!introShown) {
          introShown = true;
          setIntroDone(true);
        }
      }
    );
    valleyInstanceRef.current = valley;
    audioStore().initAudio();

    return () => {
      valley.dispose();
      valleyInstanceRef.current = null;
      audioStore().dispose();
    };
  }, []);

  const handleToggleSound = () => {
    const store = audioStore();
    if (!store.isInitialized) return;
    const muted = store.toggleMute();
    setSoundPlaying(!muted);
  };

  const openSection = (section: Exclude<StudioSection, null>) => {
    setActiveSection(section);
    valleyInstanceRef.current?.startHoverTransition();
  };

  const handleOpenSection = (
    e: React.MouseEvent<HTMLAnchorElement>,
    section: Exclude<StudioSection, null>
  ) => {
    e.preventDefault();
    openSection(section);
  };

  const handleCloseSection = () => {
    setActiveSection(null);
    valleyInstanceRef.current?.stopHoverTransition();
  };

  return (
    <>
      <div id="valley" ref={valleyContainerRef} aria-hidden="true">
        <div className="js-canvas-container" />
      </div>

      <div className={`ui${introDone ? ' on' : ''}`} id="ui">
        <header>
          <a
            className="logo"
            href="#top"
            aria-label={PROFILE.brand}
            onClick={(e) => {
              e.preventDefault();
              handleCloseSection();
            }}
          >
            {PROFILE.brand}
          </a>
          <nav aria-label="Main">
            <a href="#projects" onClick={(e) => handleOpenSection(e, 'projects')}>
              Projects
            </a>
            <a href="#about" onClick={(e) => handleOpenSection(e, 'about')}>
              About
            </a>
            <a href="#skills" onClick={(e) => handleOpenSection(e, 'skills')}>
              Skills
            </a>
            <a
              className="pill"
              href="#contact"
              onClick={(e) => handleOpenSection(e, 'contact')}
            >
              Let’s talk
            </a>
          </nav>
        </header>

        <section className="hero">
          <div className="hero-badge">
            <span className="hero-badge-dot" aria-hidden="true" />
            <span>{PROFILE.degree}</span>
          </div>
          <h1>{PROFILE.tagline}</h1>
          <p className="cap">
            {PROFILE.fullName} · Aspiring Software Developer
            <br />
            {PROFILE.focus}
          </p>
          <div className="hero-cta-row">
            <a
              className="go"
              href="#projects"
              id="go"
              aria-label="Explore projects"
              title="Explore projects"
              onPointerEnter={() =>
                valleyInstanceRef.current?.startHoverTransition()
              }
              onPointerLeave={() => {
                if (!activeSection) {
                  valleyInstanceRef.current?.stopHoverTransition();
                }
              }}
              onClick={(e) => handleOpenSection(e, 'projects')}
            >
              <svg viewBox="0 0 24 24">
                <path d="M4 12h16M14 6l6 6-6 6" />
              </svg>
            </a>
          </div>
        </section>

        <div className="mobile-quick-nav" aria-label="Quick navigation">
          <button type="button" onClick={() => openSection('projects')}>
            Projects
          </button>
          <button type="button" onClick={() => openSection('about')}>
            About
          </button>
          <button type="button" onClick={() => openSection('skills')}>
            Skills
          </button>
        </div>

        <div className="corner-left" aria-label="Social links">
          <a
            href={PROFILE.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="social-icon-link"
            aria-label="GitHub Profile"
            title="GitHub"
          >
            <Github className="w-4 h-4" />
          </a>
          <a
            href={PROFILE.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="social-icon-link"
            aria-label="LinkedIn Profile"
            title="LinkedIn"
          >
            <Linkedin className="w-4 h-4" />
          </a>
          <a
            href={`mailto:${PROFILE.email}`}
            className="social-icon-link"
            aria-label="Email Shahbaj"
            title={PROFILE.email}
          >
            <Mail className="w-4 h-4" />
          </a>
        </div>

        <div className="corner">
          <span>Scroll to wander</span>
          <i />
          <button
            type="button"
            className="sound"
            id="sound"
            aria-pressed={soundPlaying}
            aria-label="Ambient sound"
            title={soundPlaying ? 'Mute ambient sound' : 'Play ambient sound'}
            onClick={handleToggleSound}
          >
            <svg viewBox="0 0 24 24">
              <path d="M4 9.5v5h3.5L12 18V6L7.5 9.5Z" />
              <path
                className="w"
                d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"
              />
              <path className="x" d="m16 10 4 4m0-4-4 4" />
            </svg>
          </button>
        </div>
      </div>

      <div className={`loader${loaded ? ' gone' : ''}`} id="loader">
        <span />
      </div>

      <StudioOverlayModal
        section={activeSection}
        onClose={handleCloseSection}
        onNavigate={(next) => setActiveSection(next)}
      />
    </>
  );
}
