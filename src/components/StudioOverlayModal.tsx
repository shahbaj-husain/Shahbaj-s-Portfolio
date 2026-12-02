import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Github,
  Linkedin,
  Mail,
  Sparkles,
  X,
} from 'lucide-react';
import {
  LEARNING_ROADMAP,
  PROFILE,
  PROFILE_STATS,
  PROJECTS,
  SKILL_GROUPS,
  type ProjectCategory,
  type SkillItem,
} from '../data/portfolioData';

export type StudioSection = 'projects' | 'about' | 'skills' | 'contact' | null;

const SECTION_ORDER: Exclude<StudioSection, null>[] = [
  'projects',
  'about',
  'skills',
  'contact',
];

interface StudioOverlayModalProps {
  section: StudioSection;
  onClose: () => void;
  onNavigate: (section: StudioSection) => void;
}

const LEVEL_STYLES: Record<SkillItem['level'], string> = {
  Core: 'border-[#ffd95e]/40 bg-[#ffd95e]/12 text-[#ffe999]',
  Practicing: 'border-[#8ed87c]/35 bg-[#8ed87c]/10 text-[#b7ebb0]',
  Learning: 'border-[#a4c2e8]/35 bg-[#a4c2e8]/10 text-[#c9e0ff]',
};

export const StudioOverlayModal: React.FC<StudioOverlayModalProps> = ({
  section,
  onClose,
  onNavigate,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [sent, setSent] = useState(false);
  const [projectFilter, setProjectFilter] = useState<ProjectCategory>('all');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedNote, setCopiedNote] = useState(false);

  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!section) return;
    setSent(false);
    setCopiedNote(false);
    panelRef.current?.scrollTo({ top: 0 });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }

      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const idx = SECTION_ORDER.indexOf(section);
      if (e.key === 'ArrowRight' && idx >= 0) {
        onNavigate(SECTION_ORDER[(idx + 1) % SECTION_ORDER.length]);
      } else if (e.key === 'ArrowLeft' && idx >= 0) {
        onNavigate(
          SECTION_ORDER[(idx - 1 + SECTION_ORDER.length) % SECTION_ORDER.length]
        );
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [section, onClose, onNavigate]);

  const filteredProjects = useMemo(() => {
    if (projectFilter === 'all') return PROJECTS;
    return PROJECTS.filter((p) => p.group === projectFilter);
  }, [projectFilter]);

  if (!section) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    setSent(true);
  };

  const handleCopyText = async (
    text: string,
    setter: React.Dispatch<React.SetStateAction<boolean>>
  ) => {
    try {
      await navigator.clipboard.writeText(text);
      setter(true);
      window.setTimeout(() => setter(false), 2200);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  const formattedMessage = `Hi Shahbaj,\n\n${
    note.trim() || "I'd love to connect and discuss a project or collaboration."
  }\n\nFrom: ${name.trim() || 'Visitor'} (${email.trim() || 'no email provided'})`;

  const mailtoHref = `mailto:${PROFILE.email}?subject=${encodeURIComponent(
    `Portfolio Inquiry from ${name.trim() || 'Visitor'}`
  )}&body=${encodeURIComponent(formattedMessage)}`;

  return (
    <div
      className="studio-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`${PROFILE.fullName} — ${section}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="studio-panel" ref={panelRef}>
        <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#f5efe2]/15">
          <div className="flex items-center gap-5 sm:gap-7 overflow-x-auto">
            {SECTION_ORDER.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => onNavigate(tab)}
                className={`relative pb-1 text-xs font-medium uppercase tracking-[0.16em] transition-colors whitespace-nowrap shrink-0 ${
                  section === tab
                    ? 'text-[#f5efe2]'
                    : 'text-[#f5efe2]/50 hover:text-[#f5efe2]/85'
                }`}
              >
                {tab === 'contact' ? 'Let’s talk' : tab}
                {section === tab && (
                  <span className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-[#ffd95e] rounded-full" />
                )}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close overlay"
            className="w-9 h-9 rounded-full border border-[#f5efe2]/25 flex items-center justify-center text-[#f5efe2]/80 hover:bg-[#f5efe2] hover:text-[#151510] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {section === 'projects' && (
          <div className="pt-7 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs text-[#f5efe2]/55 tracking-[0.14em] uppercase">
                  Selected Work · {PROJECTS.length} Live Deployments
                </p>
                <h2
                  className="mt-2 text-4xl sm:text-5xl font-normal tracking-tight text-[#f5efe2]"
                  style={{ fontFamily: '"Antonio", "Arial Narrow", sans-serif' }}
                >
                  Projects Built While Learning
                </h2>
                <p className="mt-2.5 text-sm sm:text-base text-[#f5efe2]/75 leading-relaxed max-w-2xl">
                  Interactive browser applications spanning 2D physics, deduction
                  logic, graph routing, pixel dithering, and kinetic typography.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: `All (${PROJECTS.length})` },
                  {
                    id: 'games',
                    label: `Games & Logic (${
                      PROJECTS.filter((p) => p.group === 'games').length
                    })`,
                  },
                  {
                    id: 'tools',
                    label: `Visualizers & Tools (${
                      PROJECTS.filter((p) => p.group === 'tools').length
                    })`,
                  },
                ] as const
              ).map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setProjectFilter(filter.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium tracking-[0.08em] uppercase border transition-colors ${
                    projectFilter === filter.id
                      ? 'bg-[#f5efe2] text-[#151510] border-[#f5efe2]'
                      : 'border-[#f5efe2]/20 text-[#f5efe2]/70 hover:border-[#f5efe2]/45 hover:text-[#f5efe2]'
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            <div className="grid gap-3.5">
              {filteredProjects.map((project) => (
                <article
                  key={project.title}
                  className="group p-4 sm:p-5 rounded-xl border border-[#f5efe2]/12 bg-[#f5efe2]/[0.025] hover:border-[#f5efe2]/30 hover:bg-[#f5efe2]/[0.05] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-2 max-w-xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#f5efe2]/60 tracking-wide tabular-nums">
                      <span className="text-[#ffd95e]/90 font-medium">
                        {project.index}
                      </span>
                      <span>·</span>
                      <span>{project.category}</span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#8ed87c]/12 text-[#b7ebb0] border border-[#8ed87c]/25 text-[10px] uppercase tracking-[0.1em]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#8ed87c]" />
                        Live
                      </span>
                    </div>
                    <h3 className="text-lg sm:text-xl font-medium text-[#f5efe2] group-hover:text-white transition-colors">
                      {project.title}
                    </h3>
                    <p className="text-sm text-[#f5efe2]/75 leading-relaxed">
                      {project.summary}
                    </p>
                    <div className="pt-1 flex flex-wrap items-center gap-1.5">
                      {project.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 py-0.5 rounded-md bg-[#f5efe2]/[0.06] border border-[#f5efe2]/10 text-[11px] text-[#f5efe2]/80"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <a
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 self-start sm:self-center px-4 py-2.5 rounded-full border border-[#f5efe2]/25 text-xs font-medium uppercase tracking-[0.12em] text-[#f5efe2] hover:bg-[#f5efe2] hover:text-[#151510] transition-colors whitespace-nowrap shrink-0"
                  >
                    Live Demo
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </article>
              ))}
            </div>
          </div>
        )}

        {section === 'about' && (
          <div className="pt-7 space-y-7">
            <div>
              <p className="text-xs text-[#f5efe2]/55 tracking-[0.14em] uppercase">
                {PROFILE.fullName} · {PROFILE.degree}
              </p>
              <h2
                className="mt-2 text-4xl sm:text-5xl font-normal tracking-tight text-[#f5efe2]"
                style={{ fontFamily: '"Antonio", "Arial Narrow", sans-serif' }}
              >
                {PROFILE.tagline}
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {PROFILE_STATS.map((stat) => (
                <div
                  key={stat.label}
                  className="p-3.5 rounded-xl border border-[#f5efe2]/12 bg-[#f5efe2]/[0.03]"
                >
                  <div className="text-[10px] uppercase tracking-[0.14em] text-[#f5efe2]/50">
                    {stat.label}
                  </div>
                  <div className="mt-1 text-sm font-medium text-[#f5efe2]">
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            <p className="text-sm sm:text-base text-[#f5efe2]/85 leading-relaxed max-w-2xl">
              I&apos;m a second-year B.Tech CSE student focused on building
              strong foundations in programming, data structures, and computer
              science. I&apos;m learning Python, C, C++, HTML, CSS, and
              JavaScript while exploring AI/ML and software development. I
              improve by practising concepts, solving problems, and building
              interactive projects.
            </p>

            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#f5efe2]/55">
                <Sparkles className="w-3.5 h-3.5 text-[#ffd95e]" />
                <span>Learning &amp; Building Roadmap</span>
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                {LEARNING_ROADMAP.map((step) => (
                  <div
                    key={step.phase}
                    className="p-4 rounded-xl border border-[#f5efe2]/12 bg-[#f5efe2]/[0.025] space-y-1.5"
                  >
                    <div className="text-[11px] uppercase tracking-[0.12em] text-[#ffd95e]/85">
                      {step.phase}
                    </div>
                    <h3 className="text-sm font-medium text-[#f5efe2]">
                      {step.title}
                    </h3>
                    <p className="text-xs text-[#f5efe2]/68 leading-relaxed">
                      {step.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                className="inline-flex items-center h-11 px-6 rounded-full bg-[#f5efe2] text-[#151510] text-xs font-medium uppercase tracking-[0.14em] hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                View {PROJECTS.length} Projects
              </button>
              <button
                type="button"
                onClick={() => onNavigate('skills')}
                className="inline-flex items-center h-11 px-6 rounded-full border border-[#f5efe2]/25 text-[#f5efe2] text-xs font-medium uppercase tracking-[0.14em] hover:bg-[#f5efe2]/10 transition-colors whitespace-nowrap"
              >
                Explore Skills
              </button>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="inline-flex items-center h-11 px-5 rounded-full text-[#f5efe2]/75 text-xs font-medium uppercase tracking-[0.14em] hover:text-[#f5efe2] transition-colors whitespace-nowrap"
              >
                Get in touch →
              </button>
            </div>
          </div>
        )}

        {section === 'skills' && (
          <div className="pt-7 space-y-7">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs text-[#f5efe2]/55 tracking-[0.14em] uppercase">
                  Technical Foundations · Beginner → Intermediate
                </p>
                <h2
                  className="mt-2 text-4xl sm:text-5xl font-normal tracking-tight text-[#f5efe2]"
                  style={{ fontFamily: '"Antonio", "Arial Narrow", sans-serif' }}
                >
                  Skills &amp; Learning Areas
                </h2>
                <p className="mt-2.5 text-sm sm:text-base text-[#f5efe2]/75 leading-relaxed max-w-2xl">
                  Building consistent strength across systems languages, web
                  fundamentals, data structures, and applied AI/ML concepts.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0 text-[11px]">
                {(['Core', 'Practicing', 'Learning'] as const).map((lvl) => (
                  <span
                    key={lvl}
                    className={`px-2.5 py-1 rounded-full border ${LEVEL_STYLES[lvl]}`}
                  >
                    {lvl}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid gap-4">
              {SKILL_GROUPS.map((group) => (
                <div
                  key={group.heading}
                  className="p-4 sm:p-5 rounded-xl border border-[#f5efe2]/12 bg-[#f5efe2]/[0.025] grid sm:grid-cols-12 gap-4 items-start"
                >
                  <div className="sm:col-span-5">
                    <div className="text-xs text-[#ffd95e]/85 tracking-wide tabular-nums">
                      {group.index} · Focus Area
                    </div>
                    <h3 className="mt-1 text-lg font-medium text-[#f5efe2]">
                      {group.heading}
                    </h3>
                  </div>
                  <div className="sm:col-span-7 space-y-3">
                    <div className="flex flex-wrap gap-2">
                      {group.items.map((skill) => (
                        <span
                          key={skill.name}
                          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium ${LEVEL_STYLES[skill.level]}`}
                        >
                          <span>{skill.name}</span>
                          <span className="text-[10px] opacity-75 uppercase tracking-wider">
                            · {skill.level}
                          </span>
                        </span>
                      ))}
                    </div>
                    <p className="text-sm text-[#f5efe2]/70 leading-relaxed">
                      {group.note}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'contact' && (
          <div className="pt-7 space-y-6">
            <div>
              <p className="text-xs text-[#f5efe2]/55 tracking-[0.14em] uppercase">
                {PROFILE.fullName} · {PROFILE.availability}
              </p>
              <h2
                className="mt-2 text-4xl sm:text-5xl font-normal tracking-tight text-[#f5efe2]"
                style={{ fontFamily: '"Antonio", "Arial Narrow", sans-serif' }}
              >
                Let’s connect &amp; collaborate.
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-[#f5efe2]/75 leading-relaxed">
                Open to learning, student collaborations, and project
                discussions. Reach out directly or send a quick note below.
              </p>
            </div>

            <div className="grid sm:grid-cols-3 gap-3 pt-1">
              <div className="flex items-center justify-between gap-2 p-3.5 rounded-xl border border-[#f5efe2]/15 bg-[#f5efe2]/[0.02] hover:border-[#f5efe2]/35 transition-colors">
                <a
                  href={`mailto:${PROFILE.email}`}
                  className="flex items-center gap-3 min-w-0 flex-1"
                >
                  <Mail className="w-4 h-4 text-[#ffd95e] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] uppercase tracking-[0.12em] text-[#f5efe2]/50">
                      Email
                    </div>
                    <div className="text-xs text-[#f5efe2] truncate">
                      {PROFILE.email}
                    </div>
                  </div>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopyText(PROFILE.email, setCopiedEmail)}
                  aria-label="Copy email address"
                  title="Copy email address"
                  className="p-2 rounded-lg border border-[#f5efe2]/15 text-[#f5efe2]/70 hover:text-[#f5efe2] hover:border-[#f5efe2]/40 transition-colors shrink-0"
                >
                  {copiedEmail ? (
                    <Check className="w-3.5 h-3.5 text-[#8ed87c]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              <a
                href={PROFILE.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[#f5efe2]/15 bg-[#f5efe2]/[0.02] hover:border-[#f5efe2]/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Github className="w-4 h-4 text-[#f5efe2]/80 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] uppercase tracking-[0.12em] text-[#f5efe2]/50">
                      GitHub
                    </div>
                    <div className="text-xs text-[#f5efe2] truncate">
                      {PROFILE.githubHandle}
                    </div>
                  </div>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#f5efe2]/45 shrink-0" />
              </a>

              <a
                href={PROFILE.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[#f5efe2]/15 bg-[#f5efe2]/[0.02] hover:border-[#f5efe2]/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Linkedin className="w-4 h-4 text-[#a4c2e8] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] uppercase tracking-[0.12em] text-[#f5efe2]/50">
                      LinkedIn
                    </div>
                    <div className="text-xs text-[#f5efe2] truncate">
                      {PROFILE.fullName}
                    </div>
                  </div>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#f5efe2]/45 shrink-0" />
              </a>
            </div>

            {sent ? (
              <div className="py-6 px-6 rounded-xl border border-[#f5efe2]/20 bg-[#f5efe2]/5 space-y-3">
                <p className="text-base font-medium text-[#f5efe2]">
                  Thanks, {name}. Your note is ready for Shahbaj.
                </p>
                <p className="text-sm text-[#f5efe2]/75">
                  Open your email app directly or copy the message to send to{' '}
                  <span className="text-[#f5efe2] font-medium">
                    {PROFILE.email}
                  </span>
                  .
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <a
                    href={mailtoHref}
                    className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-[#f5efe2] text-[#151510] text-xs font-medium uppercase tracking-[0.14em]"
                  >
                    Open Email App
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(formattedMessage, setCopiedNote)
                    }
                    className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full border border-[#f5efe2]/25 text-[#f5efe2] text-xs font-medium uppercase tracking-[0.14em] hover:bg-[#f5efe2]/10"
                  >
                    {copiedNote ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#8ed87c]" />
                        Copied Note
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Message
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="inline-flex items-center h-10 px-4 text-xs font-medium uppercase tracking-[0.14em] text-[#f5efe2]/70 hover:text-[#f5efe2]"
                  >
                    Edit
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs uppercase tracking-[0.14em] text-[#f5efe2]/70">
                      Name
                    </span>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="w-full h-11 px-3.5 rounded-lg bg-[#141917] border border-[#f5efe2]/18 text-sm text-[#f5efe2] placeholder:text-[#f5efe2]/35 focus:border-[#f5efe2]"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs uppercase tracking-[0.14em] text-[#f5efe2]/70">
                      Email
                    </span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full h-11 px-3.5 rounded-lg bg-[#141917] border border-[#f5efe2]/18 text-sm text-[#f5efe2] placeholder:text-[#f5efe2]/35 focus:border-[#f5efe2]"
                    />
                  </label>
                </div>
                <label className="block space-y-1.5">
                  <span className="text-xs uppercase tracking-[0.14em] text-[#f5efe2]/70">
                    Message
                  </span>
                  <textarea
                    rows={3}
                    required
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Share a project idea, collaboration, or hello..."
                    className="w-full p-3.5 rounded-lg bg-[#141917] border border-[#f5efe2]/18 text-sm text-[#f5efe2] placeholder:text-[#f5efe2]/35 focus:border-[#f5efe2] resize-none"
                  />
                </label>
                <div className="pt-2 flex items-center justify-end gap-4">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-xs uppercase tracking-[0.14em] text-[#f5efe2]/70 hover:text-[#f5efe2]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center h-11 px-7 rounded-full bg-[#f5efe2] text-[#151510] text-xs font-medium uppercase tracking-[0.14em] hover:opacity-90 transition-opacity"
                  >
                    Prepare message
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        <div className="mt-8 pt-4 border-t border-[#f5efe2]/10 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#f5efe2]/45 tracking-[0.1em] uppercase">
          <span>{PROFILE.fullName} · Portfolio</span>
          <span className="hidden sm:inline">← / → Switch tabs · ESC Close</span>
        </div>
      </div>
    </div>
  );
};
