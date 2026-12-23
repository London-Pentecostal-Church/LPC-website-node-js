// Static website content and the defaults used before saved configuration loads.
// Keep asset paths relative (starting ./assets/): scripts/build.mjs scans these
// files to protect referenced media from deletion in the admin asset library.

export const NAVIGATION = [
  { label: "Home", to: "/home" },
  { label: "About", to: "/about" },
  { label: "Ministries", to: "/ministries" },
  { label: "Youth", to: "/youth" },
  { label: "Branches", to: "/branches" },
  { label: "Our Ministers", to: "/pastors" },
  { label: "Watch", to: "/watch" },
  { label: "Contact", to: "/contact" },
];

export const DEFAULT_THEME = {
  logo: "./assets/images/brand/normalized/lpc-logo.png",
  primary: "#8F0F14",
  mid: "#6F0C10",
  dark: "#4F080B",
  accent: "#f4bd3e",
  soft: "#fff0ec",
};

export const DEFAULT_WORDMARK = ["London", "Pentecostal", "Church"];

export const HOME_HERO_STORAGE_KEY = "LPC_HOME_HERO_CONFIG";

export const DEFAULT_HOME_HERO = {
  video: "./assets/videos/LPC_30s.mp4",
  poster: "./assets/images/derived/hero-crowd-plain.jpg",
  focal: "center 42%",
  mobileFocal: "center 38%",
  scale: "1",
  mobileScale: "1",
  fit: "cover",
  mobileFit: "cover",
  label: "Regular church events",
  title: "LPC worship, baptism, prayer, and fellowship",
};

export const DEFAULT_SITE_SETTINGS = {
  topbarSlogan: "Celebrating 25 Years of God's Faithfulness",
};

export const DEFAULT_PASTOR_THOUGHT = {
  kicker: "Pastor's Thought",
  title: "A word of encouragement for this week.",
  author: "LPC Pastoral Team",
  date: "",
  body: "Use this space to share a short pastoral reflection, Scripture encouragement, or thought connected to the messages and worship life of the church.",
  ctaText: "Watch Sermons",
  ctaHref: "#/watch",
};

/** Default hero frame for a page or branch image. */
export function heroDefault(desktopImage) {
  return {
    video: "",
    desktopImage,
    mobileImage: "",
    desktopFocal: "center",
    mobileFocal: "center",
    desktopScale: "1",
    mobileScale: "1",
    desktopFit: "cover",
    mobileFit: "cover",
  };
}

/** Editable page heroes, in the order the admin dashboard lists them. */
export const PAGE_HERO_DEFAULTS = {
  "plan-your-visit": heroDefault("./assets/images/derived/visit-family.jpg"),
  ministries: heroDefault("./assets/images/ministries/ministries-banner.jpg"),
  youth: heroDefault("./assets/images/youth/youth-banner.svg"),
  branches: heroDefault("./assets/images/derived/branches-hero.jpg"),
  about: heroDefault("./assets/images/derived/branches-hero.jpg"),
  pastors: heroDefault("./assets/images/pastors/pastors-banner.jpg"),
  watch: heroDefault("./assets/images/derived/watch-camera.jpg"),
  contact: heroDefault("./assets/images/derived/contact-reach-out.jpg"),
};

/** Fallback media channels used when a branch has not saved its own links. */
export const MEDIA_SOURCES = {
  home: {
    title: "LPC Main Church Media",
    watchTitle: "Watch LPC online",
    youtubeHandle: "@LondonPentecostalChurch",
    youtubeUrl: "https://www.youtube.com/c/londonpentecostalchurch",
    socials: [
      ["Facebook", "https://www.facebook.com/lpcchurchlondon/", "News, photos & events"],
      ["Instagram", "https://www.instagram.com/londonpentecostalchurch/", "Photos from church life"],
      ["YouTube", "https://www.youtube.com/c/londonpentecostalchurch", "Live streams & sermons"],
    ],
  },
  basildon: {
    title: "Basildon Media Collection",
    watchTitle: "Watch Basildon online",
    youtubeHandle: "@BasildonPentecostalChurch",
    youtubeUrl: "https://www.youtube.com/@BasildonPentecostalChurch/streams",
    socials: [
      ["Facebook", "https://www.facebook.com/basildonpentecostalchurch/", "News, photos & events"],
      ["YouTube", "https://www.youtube.com/@BasildonPentecostalChurch/streams", "Live streams & sermons"],
    ],
  },
  chelmsford: {
    title: "Chelmsford Media Collection",
    watchTitle: "Watch CPC online",
    youtubeHandle: "@ChelmsfordPentecostalChurch",
    youtubeUrl: "https://www.youtube.com/@ChelmsfordPentecostalChurch",
    socials: [
      ["Facebook", "https://www.facebook.com/cpcchurchlpc/?locale=en_GB", "News, photos & events"],
      ["Instagram", "https://www.instagram.com/cpcchurchuk/", "Photos from church life"],
      ["YouTube", "https://www.youtube.com/@ChelmsfordPentecostalChurch", "Live streams & sermons"],
    ],
  },
  harlow: {
    title: "Harlow Media Collection",
    watchTitle: "Harlow branch media",
    socials: [
      ["Facebook", "https://www.facebook.com/hpcchurchlpc/?locale=en_GB", "News, photos & events"],
    ],
  },
  "south-london": {
    title: "South London Media Collection",
    watchTitle: "Watch SLPC online",
    youtubeHandle: "@SouthLondonPentecostalChurch",
    youtubeUrl: "https://www.youtube.com/@SouthLondonPentecostalChurch",
    socials: [
      ["YouTube", "https://www.youtube.com/@SouthLondonPentecostalChurch", "Live streams & sermons"],
    ],
  },
};

/** The senior pastor is fixed; associate pastors come from saved configuration. */
export const SENIOR_PASTOR = {
  name: "Pr Sam John",
  role: "President & Senior Minister",
  image: "./assets/images/team/sam-john-hero.png",
};

export const SEED_PASTOR_CONFIG = {
  people: {
    "pastor-1": { name: "Pr Binoy Jose", role: "Associate Pastor", image: "./assets/images/team/binoy-jose.jpg", intro: "" },
    "pastor-2": { name: "Pr Tiju Thomas", role: "Associate / Youth Pastor", image: "./assets/images/team/tiju-thomas.jpg", intro: "" },
    "pastor-3": { name: "Pr Joseph Varghese", role: "Associate Pastor", image: "./assets/images/team/joseph-varghese.jpg", intro: "" },
    "pastor-4": { name: "Pr Eugene Skaria", role: "Associate Pastor", image: "./assets/images/team/eugene-skaria.jpg", intro: "" },
  },
};

/**
 * Images inside page bodies that admins can swap from "Images within pages".
 * Heroes, branch cards, pastors and the footer have their own editors.
 */
export const PAGE_IMAGE_PAGES = ["home", "about", "ministries", "youth", "plan-your-visit", "watch", "contact"];

export const PAGE_IMAGES = {
  "/home": [{ src: "./assets/images/derived/welcome-congregation.jpg", alt: "The LPC church family gathered together outdoors" }],
  "/about": [
    { src: "./assets/images/derived/about-listening.jpg", alt: "A full hall listening to the preaching at LPC" },
    { src: "./assets/images/derived/about-gathering.jpg", alt: "Church members standing together during a service" },
  ],
  "/ministries": [
    { src: "./assets/images/ministries/food-bank-art.svg", alt: "Illustration of three volunteers packing boxes of fresh food" },
    { src: "./assets/images/ministries/sunday-school-art.svg", alt: "Illustration of a teacher and two children around an open Bible" },
    { src: "./assets/images/ministries/youth-art.svg", alt: "Illustration of three smiling young friends" },
    { src: "./assets/images/ministries/women-art.svg", alt: "Illustration of three women sharing coffee around an open Bible" },
  ],
  "/contact": [{ src: "./assets/images/derived/contact-building.jpg", alt: "The entrance of the Oasis Centre, a brick building with a blue sign above the door" }],
  "/plan-your-visit": [{ src: "./assets/images/derived/visit-hall.jpg", alt: "Inside the hall at LPC, with church members gathered at the front" }],
  "/youth": [
    { src: "./assets/images/youth/worship.svg", alt: "Illustration of two young people singing together" },
    { src: "./assets/images/youth/scripture.svg", alt: "Illustration of two young people reading the Bible at a table" },
    { src: "./assets/images/youth/friendship.svg", alt: "Illustration of four friends laughing together" },
    { src: "./assets/images/youth/mentoring.svg", alt: "Illustration of a youth leader and a teenager with an open Bible" },
  ],
};

export const ASSET_PLACEHOLDERS = {
  homeVideo: "./assets/videos/baptism-hero.mp4",
  homePoster: "./assets/images/derived/hero-crowd-plain.jpg",
};
