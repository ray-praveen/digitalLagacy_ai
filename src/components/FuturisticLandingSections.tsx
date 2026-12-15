import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { STITCH_IMAGES } from '../data/initialVault';
import { ViewId } from '../types/legacy';
import { ResilientImage } from './ResilientImage';

interface FuturisticHeroProps {
  isVerifiedUser: boolean;
  onNavigate: (view: ViewId, options?: { authTab?: 'login' | 'signup'; sectionId?: string }) => void;
}

export function FuturisticHeroSection({ isVerifiedUser, onNavigate }: FuturisticHeroProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl glass-card futuristic-grid px-gutter-md md:px-gutter-xl py-gutter-xl md:py-section">
      {/* Subtle Ambient Glow Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-[480px] h-[220px] rounded-full bg-gradient-to-r from-sky-aqua/30 via-mint-glow/25 to-mist-aqua/30 blur-3xl"
      />

      {/* Flanking Floating Memory Portrait Cards (Inspired by 00:01–00:03 of video) */}
      <div className="hidden lg:block pointer-events-none">
        <motion.div
          initial={{ opacity: 0, x: -24, y: 12 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="orb-float absolute left-6 top-10 w-32 rounded-2xl glass-card p-1.5 shadow-lg -rotate-3"
        >
          <ResilientImage
            src={STITCH_IMAGES.avatarGlenn}
            alt="Glenn Parker"
            className="w-full h-24 object-cover rounded-xl"
            fallbackIcon="person"
          />
          <p className="font-label text-[11px] text-center py-1 truncate">Glenn · Vault Owner</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: -24, y: 20 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          transition={{ duration: 0.75, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="orb-float absolute left-14 bottom-10 w-36 rounded-2xl glass-card p-1.5 shadow-lg rotate-2"
          style={{ animationDelay: '1.1s' }}
        >
          <ResilientImage
            src={STITCH_IMAGES.familyMichigan}
            alt="Lake Michigan family trip"
            className="w-full h-24 object-cover rounded-xl"
            fallbackIcon="photo_library"
          />
          <p className="font-label text-[11px] text-center py-1 truncate">Michigan · 2025</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 24, y: 12 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          transition={{ duration: 0.7, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="orb-float absolute right-6 top-10 w-32 rounded-2xl glass-card p-1.5 shadow-lg rotate-3"
          style={{ animationDelay: '0.6s' }}
        >
          <ResilientImage
            src={STITCH_IMAGES.connorBornVideo}
            alt="Connor milestone video"
            className="w-full h-24 object-cover rounded-xl"
            fallbackIcon="movie"
          />
          <p className="font-label text-[11px] text-center py-1 truncate">Connor · Age 18</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 24, y: 20 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          transition={{ duration: 0.75, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="orb-float absolute right-14 bottom-10 w-36 rounded-2xl glass-card p-1.5 shadow-lg -rotate-2"
          style={{ animationDelay: '1.7s' }}
        >
          <ResilientImage
            src={STITCH_IMAGES.familyToronto}
            alt="Toronto adventure"
            className="w-full h-24 object-cover rounded-xl"
            fallbackIcon="luggage"
          />
          <p className="font-label text-[11px] text-center py-1 truncate">Toronto · Story</p>
        </motion.div>
      </div>

      {/* Hub-and-Spoke Luminous Core (Inspired by 00:00 of video) */}
      <div className="relative z-10 max-w-2xl mx-auto text-center space-y-gutter-lg">
        <div className="relative flex items-center justify-center py-2">
          {/* Animated SVG Connector Lines */}
          <svg
            viewBox="0 0 480 90"
            className="hidden sm:block w-full max-w-md h-20"
            aria-hidden="true"
          >
            <path
              d="M 55 24 H 170 L 205 45"
              fill="none"
              stroke="rgba(0, 103, 131, 0.28)"
              strokeWidth="1.6"
              className="circuit-dash"
            />
            <path
              d="M 55 68 H 170 L 205 45"
              fill="none"
              stroke="rgba(10, 107, 88, 0.28)"
              strokeWidth="1.6"
              className="circuit-dash"
            />
            <path
              d="M 425 24 H 310 L 275 45"
              fill="none"
              stroke="rgba(0, 103, 131, 0.28)"
              strokeWidth="1.6"
              className="circuit-dash"
            />
            <path
              d="M 425 68 H 310 L 275 45"
              fill="none"
              stroke="rgba(10, 107, 88, 0.28)"
              strokeWidth="1.6"
              className="circuit-dash"
            />
          </svg>

          {/* 4 Orbiting Micro Feature Tiles */}
          <div className="hidden sm:flex absolute inset-0 max-w-md mx-auto items-center justify-between px-1 pointer-events-none">
            <div className="flex flex-col gap-5">
              <motion.div
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.15 }}
                className="w-10 h-10 rounded-xl glass-card flex items-center justify-center text-light-primary dark:text-dark-primary shadow-sm"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  lock
                </span>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.25 }}
                className="w-10 h-10 rounded-xl glass-card flex items-center justify-center text-light-secondary dark:text-dark-secondary shadow-sm"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  graphic_eq
                </span>
              </motion.div>
            </div>
            <div className="flex flex-col gap-5">
              <motion.div
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 }}
                className="w-10 h-10 rounded-xl glass-card flex items-center justify-center text-light-primary dark:text-dark-primary shadow-sm"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  auto_awesome
                </span>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 }}
                className="w-10 h-10 rounded-xl glass-card flex items-center justify-center text-light-secondary dark:text-dark-secondary shadow-sm"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  diversity_1
                </span>
              </motion.div>
            </div>
          </div>

          {/* Center Brand Mark */}
          <motion.div
            initial={{ scale: 0.75, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 220, damping: 18 }}
            whileHover={{ scale: 1.07, rotate: -2 }}
            className="sm:absolute left-1/2 sm:-translate-x-1/2 w-16 h-16 rounded-full bg-gradient-to-br from-sky-aqua via-mist-aqua to-mint-glow border border-white shadow-[0_16px_30px_rgba(0,103,131,0.24)] flex items-center justify-center text-white font-headline text-4xl font-semibold"
          >
            L
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.1 }}
          className="space-y-gutter-md"
        >
          <span className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 bg-light-surface-container-lowest/85 dark:bg-dark-surface-container-high/85 border border-white/80 font-label text-label-sm shadow-sm">
            <span className="w-2 h-2 rounded-full bg-light-secondary animate-pulse" />
            <span>With a new kind of legacy companion</span>
          </span>

          <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            Preserving the <em className="italic">past</em>,
            <br />
            to empower the <em className="italic">future</em>
          </h1>

          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xl mx-auto text-pretty">
            Store important documents and family memories in one encrypted vault, let LegacyLens Gemini AI filter noise and find meaning, and pass wisdom forward seamlessly.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-gutter-md pt-2">
            <motion.button
              type="button"
              whileHover={{ y: -2, scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() =>
                isVerifiedUser
                  ? onNavigate('dash')
                  : onNavigate('auth', { authTab: 'signup' })
              }
              className="rounded-full px-gutter-xl py-3.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink shadow-md font-label text-label-lg whitespace-nowrap"
            >
              {isVerifiedUser ? 'Open your vault' : 'Create your vault'}
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                document
                  .getElementById('ai-experience')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="rounded-full px-gutter-xl py-3.5 glass-card text-light-on-surface dark:text-dark-on-surface font-label text-label-lg whitespace-nowrap"
            >
              Explore AI features
            </motion.button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

const INSIGHT_PILLS = [
  'Filter duplicate noise automatically',
  'Distill life lessons with Gemini AI',
  'Verify two trustees before unlock',
];

export function FuturisticBentoSection() {
  const [pillIndex, setPillIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setPillIndex((prev) => (prev + 1) % INSIGHT_PILLS.length);
    }, 2600);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="space-y-gutter-lg">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
          Intelligent Architecture
        </span>
        <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
          Built for <em className="italic">every</em> generation
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Three patented pillars uniting encrypted vault security, LegacyLens AI curation, and controlled family transfer.
        </p>
      </div>

      {/* Top Row: 3 Bento Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
        {/* Card 1: Encrypted Vault + Mini Bar Chart */}
        <motion.article
          whileHover={{ y: -4 }}
          transition={{ duration: 0.2 }}
          className="glass-card rounded-2xl p-gutter-lg flex flex-col justify-between gap-gutter-md"
        >
          <div className="rounded-xl p-gutter-md bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 space-y-3">
            <div className="flex items-center justify-between font-label text-label-sm">
              <span>Encrypted Vault Mix</span>
              <span className="text-light-secondary dark:text-dark-secondary">AES-256</span>
            </div>
            <div className="flex items-end gap-2 h-20 pt-2">
              {[
                { label: 'Docs', pct: '64%', tone: 'from-sky-aqua to-light-primary' },
                { label: 'Photos', pct: '92%', tone: 'from-mist-aqua to-mint-glow' },
                { label: 'Voice', pct: '48%', tone: 'from-sky-aqua to-mint-glow' },
                { label: 'Wishes', pct: '76%', tone: 'from-mint-glow to-light-secondary' },
              ].map((bar) => (
                <div key={bar.label} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                  <div
                    className={`w-full rounded-t-lg bg-gradient-to-t ${bar.tone}`}
                    style={{ height: bar.pct }}
                  />
                  <span className="font-label text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {bar.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h3 className="font-headline text-title-lg">Securely store in your vault</h3>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              Effortlessly upload the documents, knowledge and memories that matter most - with patented AI vault technology that brings peace of mind.
            </p>
          </div>
        </motion.article>

        {/* Card 2: LegacyLens AI Auto-Cycling Insight Stack */}
        <motion.article
          whileHover={{ y: -4 }}
          transition={{ duration: 0.2 }}
          className="glass-card rounded-2xl p-gutter-lg flex flex-col justify-between gap-gutter-md"
        >
          <div className="rounded-xl p-gutter-md bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 h-32 flex flex-col items-center justify-center relative overflow-hidden">
            <span className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2">
              LegacyLens Real-Time Curation
            </span>
            <AnimatePresence mode="wait">
              <motion.div
                key={pillIndex}
                initial={{ opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.96 }}
                transition={{ duration: 0.35 }}
                className="rounded-full px-4 py-2 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-sm shadow-sm flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  auto_awesome
                </span>
                <span>{INSIGHT_PILLS[pillIndex]}</span>
              </motion.div>
            </AnimatePresence>
          </div>
          <div>
            <h3 className="font-headline text-title-lg">AI helps you curate what matters</h3>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              LegacyLens, upload and find meaning, filtering the noise and giving context to memories - with our cutting-edge AI companion that does the hard work for you.
            </p>
          </div>
        </motion.article>

        {/* Card 3: Floating Trust Core */}
        <motion.article
          whileHover={{ y: -4 }}
          transition={{ duration: 0.2 }}
          className="glass-card rounded-2xl p-gutter-lg flex flex-col justify-between gap-gutter-md"
        >
          <div className="rounded-xl p-gutter-md bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 h-32 flex items-center justify-center">
            <div className="relative flex items-center justify-center">
              <span className="absolute w-20 h-20 rounded-full border border-sky-aqua/40 animate-ping" />
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-aqua via-mist-aqua to-mint-glow flex items-center justify-center text-cta-ink shadow-md border border-white">
                <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
                  verified_user
                </span>
              </div>
            </div>
          </div>
          <div>
            <h3 className="font-headline text-title-lg">Transfer knowledge seamlessly</h3>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              Connect more deeply with the people who matter most - with automated knowledge transfer that changes how families and generations interact.
            </p>
          </div>
        </motion.article>
      </div>

      {/* Bottom Row: 2 Wide Bento Cards (Table + Rotating Circle Orbit) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <div className="lg:col-span-7 glass-card rounded-2xl p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div className="rounded-xl p-gutter-md bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 divide-y divide-light-outline-variant/25">
            {[
              { name: 'Will & testament · Legal', status: 'Two-Trustee Locked', tone: 'bg-light-tertiary-container/50 text-light-on-tertiary-container' },
              { name: 'Lake Michigan RV · 14 photos', status: 'LegacyLens Tagged', tone: 'bg-light-secondary-container text-light-on-secondary-container' },
              { name: 'Connor · 18th Birthday Video', status: 'June 2031', tone: 'bg-sky-aqua/30 text-light-primary dark:text-dark-primary' },
            ].map((row) => (
              <div key={row.name} className="py-2.5 flex items-center justify-between gap-2">
                <span className="font-title text-label-lg truncate">{row.name}</span>
                <span className={`rounded-full px-3 py-0.5 font-label text-[11px] shrink-0 ${row.tone}`}>
                  {row.status}
                </span>
              </div>
            ))}
          </div>
          <div>
            <h3 className="font-headline text-title-lg">All family records in clear order</h3>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              Documents, milestone wishes, and voice reflections live side-by-side with exact unlock conditions.
            </p>
          </div>
        </div>

        <div className="lg:col-span-5 glass-card rounded-2xl p-gutter-lg flex flex-col justify-between gap-gutter-md overflow-hidden">
          <div className="relative h-36 flex items-center justify-center">
            <div className="w-32 h-32 rounded-full border border-dashed border-sky-aqua/60 orbit-spin relative flex items-center justify-center">
              {['B', 'C', 'A', 'M'].map((init, i) => {
                const pos = [
                  '-top-3 left-1/2 -translate-x-1/2',
                  'top-1/2 -right-3 -translate-y-1/2',
                  '-bottom-3 left-1/2 -translate-x-1/2',
                  'top-1/2 -left-3 -translate-y-1/2',
                ][i];
                return (
                  <span
                    key={init}
                    className={`orbit-spin-reverse absolute ${pos} w-7 h-7 rounded-full bg-gradient-to-br from-mist-aqua to-mint-glow text-cta-ink font-label text-label-sm flex items-center justify-center shadow-sm border border-white`}
                  >
                    {init}
                  </span>
                );
              })}
            </div>
            <div className="absolute w-11 h-11 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container shadow-md flex items-center justify-center border border-sky-aqua/40">
              <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                shield_with_heart
              </span>
            </div>
          </div>
          <div>
            <h3 className="font-headline text-title-lg">For your trusted Circle</h3>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              Invite spouses, children, and advisors with granular roles and automatic check-in reminders.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

const ARC_CARDS = [
  {
    icon: 'lock',
    title: 'Encrypted Vault',
    desc: 'Zero-knowledge client encryption before files ever leave your device.',
  },
  {
    icon: 'center_focus_strong',
    title: 'LegacyLens Vision',
    desc: 'Face identification, duplicate noise filtering, and story tagging.',
  },
  {
    icon: 'auto_awesome',
    title: 'Gemini AI Companion',
    desc: 'Turn voice thoughts and photos into heartfelt letters and life lessons.',
  },
  {
    icon: 'graphic_eq',
    title: 'Voice Keepsake',
    desc: 'Breathing-orb voice recorder saved directly onto family memories.',
  },
  {
    icon: 'schedule_send',
    title: 'Milestone Transfer',
    desc: 'Deliver unlocked wishes on birthdays, weddings, or two-trustee approval.',
  },
];

export function FannedArcCarouselSection() {
  const [activeIndex, setActiveIndex] = useState(2);

  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % ARC_CARDS.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, []);

  const activeCard = ARC_CARDS[activeIndex];

  return (
    <div className="glass-card rounded-2xl p-gutter-xl text-center space-y-gutter-lg overflow-hidden">
      <div className="max-w-xl mx-auto space-y-2">
        <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
          Unified Ecosystem
        </span>
        <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg">
          Connect every memory <em className="italic">in seconds</em>
        </h2>
      </div>

      {/* 5-Card Fanned Arc */}
      <div className="flex items-center justify-center gap-2 sm:gap-4 py-gutter-md overflow-x-auto">
        {ARC_CARDS.map((card, idx) => {
          const offset = idx - activeIndex;
          const isCenter = idx === activeIndex;
          const rotateDeg = offset * 6;
          const translateY = Math.abs(offset) * 10;

          return (
            <motion.button
              key={card.title}
              type="button"
              onClick={() => setActiveIndex(idx)}
              animate={{
                rotate: rotateDeg,
                y: translateY,
                scale: isCenter ? 1.12 : 0.92,
                opacity: isCenter ? 1 : 0.65,
              }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              className={`w-20 h-20 sm:w-24 sm:h-24 rounded-2xl flex items-center justify-center shrink-0 border transition-shadow ${
                isCenter
                  ? 'bg-gradient-to-br from-sky-aqua via-mist-aqua to-mint-glow text-cta-ink border-white shadow-xl'
                  : 'glass-card text-light-primary dark:text-dark-primary border-white/70'
              }`}
              aria-label={card.title}
            >
              <span className="material-symbols-outlined text-[30px]" aria-hidden="true">
                {card.icon}
              </span>
            </motion.button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeCard.title}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
          className="max-w-md mx-auto space-y-1"
        >
          <h3 className="font-headline text-title-lg">{activeCard.title}</h3>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {activeCard.desc}
          </p>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

const TESTIMONIALS = [
  {
    name: 'Glenn Parker',
    role: 'Father of two · Evanston, IL',
    quote:
      'Recording the story of the night Connor was born—and knowing he’ll hear it in my voice on his 18th birthday—gave our family a peace of mind I didn’t know software could offer.',
  },
  {
    name: 'Brittney Parker',
    role: 'Family Trustee · Illinois',
    quote:
      'LegacyLens organized thousands of scattered road-trip photos and linked our home deed and savings guide cleanly so nothing gets lost.',
  },
  {
    name: 'Mark Ellis',
    role: 'Estate Attorney · Chicago',
    quote:
      'Two-trustee verification gives families genuine legal clarity without sacrificing warmth or privacy.',
  },
];

export function EnvelopeTestimonialsSection() {
  const [index, setIndex] = useState(0);
  const current = TESTIMONIALS[index];

  return (
    <div className="text-center space-y-gutter-lg py-gutter-md">
      <div className="space-y-1">
        <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg">
          Words of <em className="italic">Appreciation</em>
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Trusted by families preserving stories, values, and critical records across generations.
        </p>
      </div>

      <div className="relative max-w-xl mx-auto pt-4 pb-2">
        {/* Background Tilted Ghost Cards */}
        <div
          aria-hidden="true"
          className="hidden sm:block absolute inset-x-10 top-6 bottom-6 rounded-2xl glass-card -rotate-3 opacity-55"
        />
        <div
          aria-hidden="true"
          className="hidden sm:block absolute inset-x-10 top-6 bottom-6 rounded-2xl glass-card rotate-3 opacity-55"
        />

        {/* Active Spotlight Card */}
        <AnimatePresence mode="wait">
          <motion.article
            key={current.name}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 250, damping: 22 }}
            className="relative z-10 glass-card rounded-2xl p-gutter-xl shadow-lg space-y-gutter-md"
          >
            <div className="flex items-center justify-center gap-1 text-warning dark:text-dark-tertiary">
              {Array.from({ length: 5 }).map((_, i) => (
                <span key={i} className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  star
                </span>
              ))}
            </div>
            <p className="font-headline italic text-title-lg text-light-on-surface dark:text-dark-on-surface">
              “{current.quote}”
            </p>
            <div>
              <p className="font-title text-label-lg">{current.name}</p>
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {current.role}
              </p>
            </div>
          </motion.article>
        </AnimatePresence>

        {/* Controls */}
        <div className="flex items-center justify-center gap-gutter-sm mt-gutter-md relative z-10">
          <button
            type="button"
            aria-label="Previous testimonial"
            onClick={() =>
              setIndex((prev) => (prev - 1 + TESTIMONIALS.length) % TESTIMONIALS.length)
            }
            className="w-10 h-10 rounded-full glass-card flex items-center justify-center hover:-translate-y-0.5 transition-transform"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              chevron_left
            </span>
          </button>
          <button
            type="button"
            aria-label="Next testimonial"
            onClick={() => setIndex((prev) => (prev + 1) % TESTIMONIALS.length)}
            className="w-10 h-10 rounded-full glass-card flex items-center justify-center hover:-translate-y-0.5 transition-transform"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              chevron_right
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
