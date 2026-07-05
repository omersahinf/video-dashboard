export type SeedSkill = {
  category: "Video" | "Text" | "Audio" | "Caption" | "Image" | "Animations" | "Transitions";
  kind: "recipe" | "preset" | "technique" | "template";
  title: string;
  description: string;
  payload?: Record<string, unknown>;
  sourceRef?: string;
  previewUrl?: string;
};

// Seed library distilled from the automation system's proven techniques
// (scene cards, production rules, discovered tactics, decisions).
export const SEED_SKILLS: SeedSkill[] = [
  {
    category: "Video",
    kind: "template",
    title: "Hero Title Traverse (Past Tense)",
    description:
      "Opening hook: subject crosses a parallax pastel scene, title words pop in additively, emphasis word red. Remotion HeroTitleTraverse.",
    payload: {
      composition: "HeroTitleTraverse",
      inputPropsTemplate: { bgField: "powder", direction: "ltr", parallax: true, wordStaggerFrames: 12, fontSize: 130 },
      slots: ["titleWords"], assetSlots: ["bgImageUrl", "poseUrls"],
    },
    sourceRef: "niche/past tense/scenes/hero-title-traverse.md",
    previewUrl: "https://minio-api.n8n-omersahin.cfd/vector-style/past-tense/hero/hero_v1.mp4",
  },
  {
    category: "Video",
    kind: "template",
    title: "Enumeration Panels (Past Tense)",
    description:
      "Narrated list beat: N tall pastel panels slide into a row alternating top/bottom, one per item, timed to word onsets. Remotion EnumerationPanels.",
    payload: {
      composition: "EnumerationPanels",
      layout: { panelW: 440, gap: 28, panelH: 880, panelY: 100 },
      entry: "alternate top/bottom, SPRING.softPop",
    },
    sourceRef: "niche/past tense/scenes/enumeration-panels.md",
  },
  {
    category: "Video",
    kind: "technique",
    title: "Veo 3.1 Fast image-to-video (16:9 seed)",
    description:
      "Always veo-3.1-fast-generate-001 @ 1080p (Lite banned). Prefer image-to-video seeded from a gpt-image-2 frame — the seed anchors style. Seeds must be 16:9 to avoid pillarbox. generateAudio:false.",
    payload: { model: "veo-3.1-fast-generate-001", resolution: "1080p", mode: "image-to-video", seedAspect: "16:9" },
    sourceRef: "docs/decisions.md 2026-07-03",
  },
  {
    category: "Image",
    kind: "preset",
    title: "Past Tense pastel style block (gpt-image-2)",
    description:
      "Mandatory style lock prepended to EVERY image prompt: flat 2D hand-drawn storybook, wobbly charcoal outline #211E1A, flat pastel fills, no gradients/shading/3D, edge-to-edge background, no text.",
    payload: { source: "remotion /catalog style.STYLE_BLOCK_IMAGE" },
    sourceRef: "niche/past tense/production-rules.md §1a",
  },
  {
    category: "Image",
    kind: "technique",
    title: "Character reference via /v1/images/edits",
    description:
      "For character consistency: download reference image, POST /v1/images/edits multipart (gpt-image-2, image=binary). Text-only generation ignores reference URLs in prompts.",
    payload: { endpoint: "/v1/images/edits", model: "gpt-image-2", size: "1920x1080", quality: "low" },
    sourceRef: "DISCOVERED_TACTICS.md",
  },
  {
    category: "Image",
    kind: "technique",
    title: "Transparent assets: gpt-image-2 + rembg",
    description:
      "gpt-image-2 cannot output real alpha. Generate, then strip background with self-hosted rembg (isnet-general-use). Objects only — never rain/particles/text/UI through rembg.",
    payload: { endpoint: "POST rembg /api/remove?model=isnet-general-use" },
    sourceRef: "docs/decisions.md 2026-07-01, solved-problems #15",
  },
  {
    category: "Audio",
    kind: "preset",
    title: "Voiceover router: Fish primary → GenAIPro fallback",
    description:
      "Fish Audio s2.1-pro-free (synchronous, ~10s, free tier) primary; GenAIPro eleven_v3 fallback (best quality, variable speed, silent-hang failure mode). Key rotation per provider.",
    payload: { fish: { model: "s2.1-pro-free", format: "mp3" }, genaipro: { model: "eleven_v3", similarity: 0.84, style: 0.15, stability: 0.45 } },
    sourceRef: "CLAUDE.md §3, workflow og1C3cXwsuXKl6XG",
  },
  {
    category: "Audio",
    kind: "technique",
    title: "Full-voiceover + atrim architecture",
    description:
      "One full voiceover + one Groq transcript per video; each chunk trims its section with FFmpeg atrim=start:end,asetpts=PTS-STARTPTS. One voice, one pacing. Never per-chunk TTS.",
    payload: { filter: "[0:a]atrim=start=S:end=E,asetpts=PTS-STARTPTS[outa]" },
    sourceRef: "IMPROVEMENTS.md #4",
  },
  {
    category: "Caption",
    kind: "technique",
    title: "Groq word-level sync (next-word-start rule)",
    description:
      "whisper-large-v3-turbo verbose_json word timestamps. Visual N ends where visual N+1's first word STARTS — silences stay on the previous visual, so audio and video never drift.",
    payload: { model: "whisper-large-v3-turbo", rule: "end[i] = start(firstWord[i+1])" },
    sourceRef: "DISCOVERED_TACTICS.md Groq syncing",
  },
  {
    category: "Text",
    kind: "preset",
    title: "Past Tense title style",
    description:
      "Baloo 2 ExtraBold / Fredoka Bold, white fill + dark outline; emphasis word red fill. Word-by-word pop with radiating ticks. Labels: Patrick Hand thin handwritten caps.",
    payload: { titleFont: "Baloo 2 ExtraBold", emphasisColor: "#D9382F", labelFont: "Patrick Hand" },
    sourceRef: "niche/past tense/style.md §3",
  },
  {
    category: "Text",
    kind: "technique",
    title: "NCA drawtext with halo (sanitize apostrophes)",
    description:
      "NCA ffmpeg HAS drawtext (font 'Arial Rounded Bold', border/halo). ASCII apostrophes must be converted to typographic ' or the filtergraph breaks.",
    payload: { font: "Arial Rounded Bold" },
    sourceRef: "solved-problems #16, #18",
  },
  {
    category: "Animations",
    kind: "preset",
    title: "Ken Burns zoompan (NCA) for stills",
    description:
      "Photos get constant subtle motion via FFmpeg zoompan in NCA compose; duration driven by the beat's Groq-timed window. Used by Real photo-kenburns path.",
    payload: { filter: "zoompan", target: "1920x1080" },
    sourceRef: "Real Asset Sourcing iz0Ar0JaWKSdf2gn",
  },
  {
    category: "Animations",
    kind: "preset",
    title: "Additive pop-in synced to narration",
    description:
      "Elements appear one per narration beat with a small scale-overshoot pop and radiating ticks; camera static — elements animate, the frame doesn't.",
    payload: { spring: "SPRING.softPop" },
    sourceRef: "niche/past tense/style.md §6",
  },
  {
    category: "Animations",
    kind: "technique",
    title: "Letter-by-letter in-place title reveal",
    description:
      "Title letters fade in IN PLACE (faint→pop, ~4 frames) triggered as the moving subject passes each letter's measured X. Never a sliding mask/wipe edge.",
    payload: { method: "measured subjectX[] trajectory + canvas measureText letter centers" },
    sourceRef: "niche/past tense/playbook-pastel-opening.md §5",
  },
  {
    category: "Transitions",
    kind: "preset",
    title: "Hard cut on palette rotation",
    description:
      "Past Tense transition system: background color field rotates per scene/topic — the palette change IS the transition. Occasional fades for mood only.",
    payload: { palette: ["powder", "lavender", "sage", "butter", "cream", "pink", "navy", "storm"] },
    sourceRef: "niche/past tense/style.md §6",
  },
  {
    category: "Transitions",
    kind: "technique",
    title: "Still-image inputs need explicit loop/setpts/trim (NCA)",
    description:
      "NCA compose does not auto-loop PNG inputs — without loop,setpts,trim you get a 1-frame video. Every still must be converted in the filtergraph before overlay/concat.",
    payload: { filter: "loop=loop=D*fps+1:size=1:start=0,setpts=N/FPS/TB,trim=duration=D" },
    sourceRef: "solved-problems #14",
  },
];
