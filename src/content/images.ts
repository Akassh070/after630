/**
 * Manifest of every photo used on the site (logos, favicon and the local
 * SVG fallback illustrations are not here — see IMPLEMENTATION_REPORT.md).
 *
 * Each entry is uploaded to Cloudinary once by
 * `npm run images:upload` (scripts/upload-images-to-cloudinary.mjs), which
 * reads this file as its source of truth. `img(key)` (src/lib/images.ts)
 * is how components read an entry; never hard-code a Cloudinary URL in a
 * component.
 *
 * Provide either `sourceUrl` (Cloudinary fetches remotely) or `localPath`
 * (upload-only — file is NOT served from the repo). Paths are resolved
 * against AFTER630_LOCAL_IMAGES_DIR (or AFTER630_HOMEPAGE_IMAGES_DIR) when
 * set, otherwise the repo root. Once an asset is on Cloudinary, localPath
 * can be omitted; the site only needs publicId.
 */

export type ImageManifestEntry = {
  /** Cloudinary public ID (folder/name, no extension). */
  publicId: string;
  alt: string;
  /** Original remote URL Cloudinary should fetch. */
  sourceUrl?: string;
  /** Repo-relative path to a local image file to upload. */
  localPath?: string;
  /**
   * Focal point as a CSS object-position (e.g. "28% 50%"), for photos whose
   * subject isn't centred. Every frame crops with object-fit: cover, and on
   * phones a landscape photo in a tall frame (or a portrait one in a wide
   * card) otherwise loses its subject. Omit for centred subjects.
   */
  position?: string;
};

export const imageManifest = {
  /* ---- Homepage pack (AI brand illustrations, Nov 2026) ---- */
  "homepage-hero": {
    publicId: "after630/homepage/hero",
    alt: "Blue-hour Himachal valley with layered mountain ridges",
  },
  "homepage-people-a-01": {
    publicId: "after630/homepage/people-a-01",
    alt: "Travellers walking a deodar woodland trail",
  },
  "homepage-people-a-02": {
    publicId: "after630/homepage/people-a-02",
    position: "26% 50%", // the group on the veranda, left of the blue pillar
    alt: "Friends sharing chai on a mountain veranda",
  },
  "homepage-people-a-03": {
    publicId: "after630/homepage/people-a-03",
    position: "32% 50%",
    alt: "Travellers sharing dinner at a mountain homestay table",
  },
  "homepage-people-a-04": {
    publicId: "after630/homepage/people-a-04",
    alt: "Friends talking beside a campfire in a mountain clearing",
  },
  "homepage-people-a-05": {
    publicId: "after630/homepage/people-a-05",
    alt: "Green Himachal forest valley in soft morning haze",
  },
  "homepage-people-b-01": {
    publicId: "after630/homepage/people-b-01",
    alt: "Misty deodar forest footpath",
  },
  "homepage-people-b-02": {
    publicId: "after630/homepage/people-b-02",
    alt: "Hill viewpoint over a winding mountain lake",
  },
  "homepage-people-b-03": {
    publicId: "after630/homepage/people-b-03",
    alt: "Quiet Himalayan panorama with layered foothills",
  },
  "homepage-people-b-04": {
    publicId: "after630/homepage/people-b-04",
    alt: "Scenic mountain highway through the hills",
  },
  "homepage-people-b-05": {
    publicId: "after630/homepage/people-b-05",
    alt: "Calm mountain stream with stones and woodland",
  },
  "homepage-way-01": {
    publicId: "after630/homepage/way-01",
    alt: "Sunlit forest clearing and walking trail in Himachal",
  },
  "homepage-way-02": {
    publicId: "after630/homepage/way-02",
    alt: "Travellers at a mountain tea stall overlooking the hills",
  },
  "homepage-way-03": {
    publicId: "after630/homepage/way-03",
    alt: "Curving mountain road through cedar forest",
  },
  "homepage-way-04": {
    publicId: "after630/homepage/way-04",
    alt: "Traveller at a grassy lake overlook in the mountains",
  },
  "homepage-way-05": {
    publicId: "after630/homepage/way-05",
    alt: "Clear shallow river over stones with forest reflections",
  },
  "homepage-beginning-01": {
    publicId: "after630/homepage/beginning-01",
    alt: "Community storytelling evening in a small cafe",
  },
  "homepage-beginning-02": {
    publicId: "after630/homepage/beginning-02",
    alt: "Relaxed courtyard gathering among plants",
  },
  "homepage-beginning-03": {
    publicId: "after630/homepage/beginning-03",
    alt: "Friends talking in a cafe, candid environmental view",
  },
  "homepage-beginning-04": {
    publicId: "after630/homepage/beginning-04",
    alt: "Shared table of chai and snacks with friends",
  },
  "homepage-beginning-05": {
    publicId: "after630/homepage/beginning-05",
    alt: "Rooftop storytelling gathering at dusk",
  },
  "homepage-closing": {
    publicId: "after630/homepage/closing",
    alt: "Expansive Himalayan valley at twilight",
  },

  /* ---- Remaining pages pack (AI brand illustrations, Nov 2026) ---- */
  "pages-trips-hero-01": {
    publicId: "after630/pages/trips-hero-01",
    alt: "Forested Himalayan valley in soft winter morning haze",
  },
  "pages-trips-hero-02": {
    publicId: "after630/pages/trips-hero-02",
    alt: "Himalayan foothill ridges under a blue-hour sky",
  },
  "pages-trips-hero-03": {
    publicId: "after630/pages/trips-hero-03",
    alt: "Mountain pass road bending through cedar forest at dusk",
  },
  "pages-live-trip-15-strangers": {
    publicId: "after630/pages/live-trip-15-strangers",
    alt: "Travellers walking a forested mountain meadow trail",
  },
  "pages-archive-01-gathering": {
    publicId: "after630/pages/archive-01-gathering",
    alt: "Illustrative cafe courtyard storytelling gathering",
  },
  "pages-experiences-riverside": {
    publicId: "after630/pages/experiences-riverside",
    alt: "Peaceful Himalayan riverside pool surrounded by forest",
  },
  "pages-about-hero-main": {
    publicId: "after630/pages/about-hero-main",
    alt: "Illustrative cafe storytelling evening in a leafy courtyard",
  },
  "pages-about-hero-inset": {
    publicId: "after630/pages/about-hero-inset",
    alt: "Quiet mountain river flowing between forested banks",
  },
  "pages-about-chapter-01": {
    publicId: "after630/pages/about-chapter-01",
    alt: "Illustrative friends chatting on a rooftop terrace at dusk",
  },
  "pages-about-chapter-02": {
    publicId: "after630/pages/about-chapter-02",
    alt: "Open winding Himalayan road toward forested mountains",
  },

  /* ---- Himachal trip: real photos from the After630 Mountain House (Nov 2026) ----
   * Shot on iPhone. Uploaded as metadata-free JPEGs (GPS/EXIF stripped before
   * upload) because the stay's exact location is only shared with confirmed
   * travellers. */
  "himachal-mountain-house-sign": {
    publicId: "after630/trips/himachal/mountain-house-sign",
    position: "50% 64%", // the sign sits in the lower third of this portrait shot
    alt: "After6.30 Mountain House wooden sign on a boulder in a Himalayan meadow",
  },
  "himachal-stay-exterior": {
    publicId: "after630/trips/himachal/stay-exterior",
    alt: "The two-storey mountain stay among deodar trees, with the group's SUV parked outside",
  },
  "himachal-village-trail": {
    publicId: "after630/trips/himachal/village-trail",
    alt: "Stone footpath past a village cottage, with mountain ridges and a cloudy blue sky",
  },
  "himachal-traditional-house": {
    publicId: "after630/trips/himachal/traditional-house",
    alt: "Traditional Himachali house with a slate roof and a marigold-lined garden path",
  },
  "himachal-hillside-village": {
    publicId: "after630/trips/himachal/hillside-village",
    alt: "Hillside village with haystacks, small farms and pine forest",
  },
  "himachal-log-wall-sign": {
    publicId: "after630/trips/himachal/log-wall-sign",
    alt: "After6.30 Mountain House sign hanging on a rustic log wall",
  },

  /* ---- Strangers & Stories 2.0, Ahmedabad, 27 Dec 2026: real event photos ----
   * From the "1_Website_size" (1200×2133, 9:16) and "3_Wide_for_banners"
   * (1920×1280, 3:2) folders of Strangers_Stories_2.0_Photos.zip; no EXIF/GPS.
   * Upload with AFTER630_LOCAL_IMAGES_DIR pointing at the folder that holds
   * the unzipped pack, e.g.
   *   AFTER630_LOCAL_IMAGES_DIR=~/Downloads npm run images:upload
   * 52-travel-route-maps is deliberately left out: a person's name is readable in it. */
  "ss2-wide-01-evening-under-the-stars": {
    publicId: "after630/events/strangers-and-stories-2/wide/01-evening-under-the-stars",
    localPath: "Strangers_Stories_2.0_Photos/3_Wide_for_banners/01-evening-under-the-stars.jpg",
    alt: "Guests at small tables in an open-air courtyard under red star lanterns and string lights, with a graffiti wall behind them",
  },
  "ss2-01-evening-under-the-stars": {
    publicId: "after630/events/strangers-and-stories-2/01-evening-under-the-stars",
    localPath: "Strangers_Stories_2.0_Photos/1_Website_size/01-evening-under-the-stars.jpg",
    alt: "Red star lanterns and string lights above a courtyard full of guests at small tables",
  },
  "ss2-03-crowd-settling-in": {
    publicId: "after630/events/strangers-and-stories-2/03-crowd-settling-in",
    localPath: "Strangers_Stories_2.0_Photos/1_Website_size/03-crowd-settling-in.jpg",
    alt: "Guests seated around low tables under star lanterns, smiling towards the front",
  },
  "ss2-10-host-opening": {
    publicId: "after630/events/strangers-and-stories-2/10-host-opening",
    localPath: "Strangers_Stories_2.0_Photos/1_Website_size/10-host-opening.jpg",
    alt: "The host speaking into a microphone beside a Strangers & Stories poster",
  },
  "ss2-14-likhit-host-laughing": {
    publicId: "after630/events/strangers-and-stories-2/14-likhit-host-laughing",
    localPath: "Strangers_Stories_2.0_Photos/1_Website_size/14-likhit-host-laughing.jpg",
    alt: "A Likhit host laughing as she speaks to the room",
  },
  "ss2-15-breaking-the-ice": {
    publicId: "after630/events/strangers-and-stories-2/15-breaking-the-ice",
    localPath: "Strangers_Stories_2.0_Photos/1_Website_size/15-breaking-the-ice.jpg",
    alt: "Guests laughing and chatting around a table during the icebreaker",
  },
  "ss2-22-new-friends": {
    publicId: "after630/events/strangers-and-stories-2/22-new-friends",
    localPath: "Strangers_Stories_2.0_Photos/1_Website_size/22-new-friends.jpg",
    alt: "Guests laughing together at a table while one of them writes",
  },
  "ss2-24-easy-laughs": {
    publicId: "after630/events/strangers-and-stories-2/24-easy-laughs",
    localPath: "Strangers_Stories_2.0_Photos/1_Website_size/24-easy-laughs.jpg",
    alt: "Two guests laughing in conversation at a round table",
  },
  "ss2-26-team-writing": {
    publicId: "after630/events/strangers-and-stories-2/26-team-writing",
    localPath: "Strangers_Stories_2.0_Photos/1_Website_size/26-team-writing.jpg",
    alt: "Three guests leaning over a table to write their story in front of a graffiti wall",
  },
  "ss2-27-writing-together": {
    publicId: "after630/events/strangers-and-stories-2/27-writing-together",
    localPath: "Strangers_Stories_2.0_Photos/1_Website_size/27-writing-together.jpg",
    alt: "Three guests at a table, one writing while the other two watch and smile",
  },
  "ss2-29-writing-the-story": {
    publicId: "after630/events/strangers-and-stories-2/29-writing-the-story",
    localPath: "Strangers_Stories_2.0_Photos/1_Website_size/29-writing-the-story.jpg",
    alt: "A guest in a yellow sweater smiling as she writes a story by hand",
  },
  "ss2-30-story-team": {
    publicId: "after630/events/strangers-and-stories-2/30-story-team",
    localPath: "Strangers_Stories_2.0_Photos/1_Website_size/30-story-team.jpg",
    alt: "Two guests in glasses writing at a table covered with paper slips",
  },
  "ss2-33-big-smile": {
    publicId: "after630/events/strangers-and-stories-2/33-big-smile",
    localPath: "Strangers_Stories_2.0_Photos/1_Website_size/33-big-smile.jpg",
    alt: "A guest in a brown jacket laughing among the seated crowd",
  },
  "ss2-35-mic-moment": {
    publicId: "after630/events/strangers-and-stories-2/35-mic-moment",
    localPath: "Strangers_Stories_2.0_Photos/1_Website_size/35-mic-moment.jpg",
    alt: "A guest in a yellow sweater speaking into a microphone from her seat",
  },
  "ss2-38-storyteller-with-mic": {
    publicId: "after630/events/strangers-and-stories-2/38-storyteller-with-mic",
    localPath: "Strangers_Stories_2.0_Photos/1_Website_size/38-storyteller-with-mic.jpg",
    alt: "A guest in glasses telling a story into a microphone from his table",
  },
  "ss2-42-reading-aloud": {
    publicId: "after630/events/strangers-and-stories-2/42-reading-aloud",
    localPath: "Strangers_Stories_2.0_Photos/1_Website_size/42-reading-aloud.jpg",
    alt: "A guest reading a story aloud into a microphone, with her teammates beside her",
  },
  "ss2-46-acting-it-out": {
    publicId: "after630/events/strangers-and-stories-2/46-acting-it-out",
    localPath: "Strangers_Stories_2.0_Photos/1_Website_size/46-acting-it-out.jpg",
    alt: "A storyteller in a white T-shirt acting out his story with a microphone in front of seated guests",
  },
  "ss2-49-applause": {
    publicId: "after630/events/strangers-and-stories-2/49-applause",
    localPath: "Strangers_Stories_2.0_Photos/1_Website_size/49-applause.jpg",
    alt: "Guests clapping as a storyteller stands and gestures towards them",
  },
  "ss2-50-likhit-prints-table": {
    publicId: "after630/events/strangers-and-stories-2/50-likhit-prints-table",
    localPath: "Strangers_Stories_2.0_Photos/1_Website_size/50-likhit-prints-table.jpg",
    alt: "Guests browsing Likhit's illustrated prints and calendars at a table",
  },
} as const satisfies Record<string, ImageManifestEntry>;

export type ImageKey = keyof typeof imageManifest;

export type VideoManifestEntry = {
  /** Cloudinary public ID (folder/name, no extension), stored as a video resource. */
  publicId: string;
  /** Short description, used as the video's accessible label. */
  alt: string;
  /** Local video file to upload (resolved like image `localPath`). */
  localPath?: string;
};

/**
 * Short real-trip and event clips. Uploaded by the same `npm run images:upload` script
 * (as Cloudinary video resources); read through `video(key)` in
 * src/lib/images.ts — never hard-code a Cloudinary video URL in a component.
 */
export const videoManifest = {
  "himachal-sunset-dog": {
    publicId: "after630/trips/himachal/sunset-dog",
    alt: "A white mountain dog watching the valley at sunset",
  },
  "himachal-meadow-dogs": {
    publicId: "after630/trips/himachal/meadow-dogs",
    alt: "Playing with friendly mountain dogs in a sunny meadow below snow peaks",
  },
  /** 29 s, 720×1280 (9:16), with music: plays with sound, so read it through `video(key, { audio: true })`. */
  "ss2-highlight": {
    publicId: "after630/events/strangers-and-stories-2/highlight",
    localPath: "Strangers_Stories_2.0_Highlight_Website_720p.mp4",
    alt: "Highlight video of Strangers & Stories 2.0 in Ahmedabad, 29 seconds, with music",
  },
} as const satisfies Record<string, VideoManifestEntry>;

export type VideoKey = keyof typeof videoManifest;
