# Digital Legacy AI — Video-Aligned Experience & Interactive Feature Plan

This plan aligns the **Digital Legacy AI** web application with your three core goals—**Securely store in your vault**, **AI helps you curate what matters**, and **Transfer knowledge seamlessly**—while bringing every interactive moment from `home-01.mp4` directly into the live product experience.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Your confirmed preferences from discovery are locked into this design:

- **Landing Hero & Three Core Goals**: Interactive floating orb constellation and live preview cards paired with the video's signature narrative (*"Preserving the past, to empower the future — with a new kind of legacy companion"*) and your three exact pillar narratives.
- **Dashboard Suggested Actions**: Floating glowing orb nodes (*Time in the military*, *Banking & savings*, *Things in the safe*) on the Home Dashboard that open the structured **"Actions list · Let's shape your story"** drawer (*Your story*, *Your money*, *Your things*).
- **LegacyLens Face Tagging & Voice Note Recorder**: Interactive clickable face rings directly on memory photos paired with a real microphone voice-note recorder (breathing glowing aqua-mint orb morphing into a playable `4:10` waveform bar, with automatic simulated timer fallback if microphone access is unavailable).

---

## 1. Overview & Core Concept

- **What It Does**: Elevates the existing Digital Legacy AI website and workspace from static suggestion cards into the fluid, living experience demonstrated in `home-01.mp4`—seamlessly linking the marketing story, proactive AI story prompts, curated family collections, and LegacyLens photo/voice capture.
- **Target Audience**: Families and parents (modeled on Glenn, Brittney, Connor, and Ava) preserving personal stories, critical documents, and milestone wisdom for future generations.
- **Key Value**: Connects the emotional promise (*"Preserving the past, to empower the future"*) directly to low-friction capture mechanisms—three floating action orbs, one-tap face tagging, and a breathing-orb voice recorder that turns a photo into a spoken keepsake.

---

## 2. User Experience & Visual Design

### Key User Flows (Aligned to `home-01.mp4`)

1. **Public Landing Showcase (`00:00 – 00:05`)**:
   - Features the luminous frosted **L-monogram** emblem alongside the editorial serif lockup, opening into *"Preserving the past, to empower the future — with a new kind of legacy companion"* and an interactive arched constellation of glowing orb nodes (sky blue, mint, warm amber).
   - Presents the three exact core goals with your copy verbatim:
     1. **Securely store in your vault** — *Effortlessly upload the documents, knowledge and memories that matter most - with patented AI vault technology that brings peace of mind.*
     2. **AI helps you curate what matters** — *LegacyLens, upload and find meaning, filtering the noise and giving context to memories - with our cutting-edge AI companion that does the hard work for you.*
     3. **Transfer knowledge seamlessly** — *Connect more deeply with the people who matter most - with automated knowledge transfer that changes how families and generations interact.*
   - Includes subtle interactive micro-previews and quick links to jump into the live vault or preview the recipient experience.

2. **Home Dashboard & Floating Actions List (`00:06 – 00:10`)**:
   - Displays *"Hello, Glenn"* with the pill badge *"We've suggested 3 actions for your legacy"* above a spatial frosted canvas containing the three glowing interactive orbs:
     - **Time in the military** (sky-blue glowing orb)
     - **Banking & savings** (slate-silver glowing orb)
     - **Things in the safe** (mint-sage glowing orb)
   - Clicking any orb—or the *"View Actions list"* trigger—opens the **"Actions list · Let's shape your story"** glass drawer/panel with the three guided rows from the video:
     - *Your story*: "What moments stand out from your time in the military?"
     - *Your money*: "Add a note to guide your family on how to use or grow your investment."
     - *Your things*: "Linking specific items to loved ones in your safe."
   - Selecting any row launches the corresponding capture flow (voice-note story capture, encrypted financial note, or safe heirloom assignment) and marks that action complete.

3. **Your Legacy Hub & Featured Story Card (`00:11 – 00:14`)**:
   - Preserves the *"Your Legacy"* view with top category chips (*Story*, *Wishes*, *Values*, *Documents*), the personal quote banner (*"Cherished memories and the moments that made me, me"* · *Shared with Brittney & the kids*), and the large frosted photo-backed **Family road trips** card showing exact media counts (*4 videos · 3 voice notes · 19 photos*) and an **Explore** pill button.

4. **Collection Detail, LegacyLens Face Rings & Breathing-Orb Voice Recorder (`00:15 – 00:29`)**:
   - **Header Controls**: Matches the video's `"New story"` and `"Done"` actions alongside `"Add to this collection"` on **Family road trips**.
   - **LegacyLens Interactive Photo Inspection** on *First stop, Michigan (Summer 2025)*:
     - A bottom-left circular **LegacyLens** scan button toggles live AI face-recognition mode.
     - Displays the floating glass badge *"Identified you, Brit and the girls"* and renders interactive circular face-highlight rings positioned over people in the photo.
     - Clicking the unrecognized face ring reveals the **"+ Identify new person"** pill button with an inline name input; saving tags the person and updates the LegacyLens prompt.
   - **Breathing-Orb Voice Note Recorder**:
     - Below the photo, the LegacyLens AI sparkle prompt asks: *"Someone new joined the memory, want to say a few words about him?"*
     - Clicking **"Add a voice note"** transitions into a glowing, breathing aqua-mint orb (using live browser microphone recording with an automatic visual timer fallback if microphone access is declined).
     - Stopping the recording morphs the orb into a playable audio waveform capsule (`▶ |||||||||||||| 4:10` or recorded duration) with real audio playback for newly recorded notes and animated bars for saved notes.

### Visual Identity & Theme
- **Aesthetic Direction**: Calm, luminous, editorial frosted-glass sanctuary inspired directly by `home-01.mp4`—warm sky-blue to aqua-mint gradients (`#BFE0EE` → `#DCEBF5` → `#F4FAFD`), translucent white glass cards (`rgba(255, 255, 255, 0.68)` with `backdrop-filter: blur(18px)`), crisp 1px inner white borders, and soft glowing orbs.
- **Typography**: `Newsreader` serif (400/500 with italic emotional accents on *past*, *future*, *Glenn*, *legacy companion*, *Family road trips*) paired with `Figtree` sans-serif for crisp UI labels and tabular numerals.
- **Motion**: Smooth `280ms–350ms` panel entrances, gentle breathing orb scale/glow keyframes during voice recording, and crisp `≤ 200ms` pill button hover elevation.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Interactive Orb Canvas + Actions List Drawer**:
  - *Chosen Approach*: Render the three suggested legacy prompts as floating glowing orbs inside a dedicated spatial card on the Home Dashboard that opens a clean *"Actions list · Let's shape your story"* drawer on click.
  - *Why*: Faithfully reproduces `00:07–00:10` of the video while keeping the desktop dashboard structured, readable, and easy to act on via keyboard or mouse.
  - *Alternatives Considered*: Keeping plain rectangular cards, which loses the signature orb identity from the video.
- **Decision 2 — Real Microphone Recording with Graceful Fallback**:
  - *Chosen Approach*: Request browser microphone access (`MediaRecorder`) when the user clicks **"Add a voice note"**, recording real playable audio stored for the session while seamlessly falling back to a live animated recording timer if permissions are blocked or unavailable in a preview iframe.
  - *Why*: Guarantees the breathing-orb → waveform transition works reliably in every environment without dead clicks or error traps.
- **Decision 3 — Preserving Full-Stack AI Companion & Local Vault Persistence**:
  - *Chosen Approach*: Keep browser persistence for vault items, face tags, notes, and actions while routing LegacyLens AI Companion conversations through the existing server-side endpoint.
  - *Why*: Ensures instant responsiveness across all views while keeping AI credentials strictly server-side.

---

## 4. Technical Architecture & Data Strategy

```
┌──────────────────────────────────────────────────────────────────────┐
│                       Digital Legacy AI App                          │
├──────────────────────────────┬───────────────────────────────────────┤
│   Public Marketing Website   │     Authenticated Vault Workspace     │
│  • Hero + L-Mark + Orb Arc   │  • Home (Quote, 3 Orbs, Actions List) │
│  • 3 Core Goals (Vault /     │  • Library (Collections / Docs /      │
│    LegacyLens AI / Transfer) │    Personal Wishes)                   │
│  • Security, Pricing, Auth,  │  • Collection Detail (LegacyLens      │
│    3-Step Setup, Recipient   │    Face Rings + Orb Voice Recorder)   │
│                              │  • AI Companion ──▶ /api/companion    │
│                              │  • Circle + Transfer Plans + Settings │
└──────────────┬───────────────┴───────────────────┬───────────────────┘
               │                                   │
               ▼                                   ▼
   ┌───────────────────────┐           ┌───────────────────────┐
   │  Local Vault Store    │           │  Express API Proxy    │
   │  (Collections, Notes, │           │  (Gemini AI Companion │
   │   Face Rings, Wishes, │           │   Model Integration)  │
   │   Voice Notes, Plans) │           └───────────────────────┘
   └───────────────────────┘
```

- **Data Model Additions**:
  - **Guided Actions**: Tracks completion state and captured notes/stories for *Your story* (military service), *Your money* (investments guide), and *Your things* (safe heirlooms).
  - **Photo Face Regions & Tags**: Stores clickable face-ring coordinates, identified people badges, and newly added names on collection photos.
  - **Voice Note Recordings**: Stores playback state, duration (`4:10` default sample or newly recorded duration), and optional playable audio URL attached to the memory.
- **Interactive State Flow**:
  - Clicking an orb on the Dashboard opens the Actions List drawer -> selecting a prompt opens capture -> saving marks the action complete and updates Legacy Completeness.
  - Clicking the LegacyLens button or face ring on *First stop, Michigan* reveals *"+ Identify new person"* -> saving updates the photo tags and prompts the breathing-orb voice recorder -> stopping recording saves and displays the playable waveform bar.
