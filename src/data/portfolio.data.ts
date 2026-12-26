/**
 * Everything the site says about the work. The AI answers from the same text,
 * so /api/ask loads this file too: keep it free of other imports.
 */
export type ProjectId = "smartnas" | "eccc-website" | "filelog";

export type SectionExtra =
  | { kind: "image"; src: string; alt: string; ratio: string }
  | { kind: "video"; src: string; poster: string; caption: string }
  | {
      kind: "videos";
      items: { src: string; poster: string; caption: string }[];
    }
  | { kind: "quotes"; items: { title: string; text: string }[] }
  | { kind: "screens"; items: { src: string; label: string }[] }
  | {
      kind: "pages";
      items: { src: string; alt: string; caption: string }[];
    }
  | { kind: "links"; items: { href: string; label: string }[] };

export interface Section {
  nav: string;
  title: string;
  text: string;
  extra?: SectionExtra;
}

export interface Project {
  id: ProjectId;
  name: string;
  meta: string;
  thumb: string;
  title: string;
  lead: string;
  facts: { label: string; value: string }[];
  suggested: string[];
  sections: Section[];
}

export const projects: Project[] = [
  {
    id: "smartnas",
    name: "SmartNas 4.0",
    meta: "Shipped 2025",
    thumb: "/work/s-thumb.jpg",
    title: "A telecom app that starts\nwith what you need",
    lead: "A ground-up redesign of Smart Axiata’s app, for users of all ages.",
    facts: [
      { label: "Role", value: "Product designer" },
      {
        label: "Team",
        value: "Customer Experience and Digital Touchpoint",
      },
      { label: "Timeline", value: "Dec 2023 to Apr 2025" },
      { label: "Result", value: "Live on the App Store and Google Play" },
    ],
    suggested: ["What did Viphou change in SmartNas?", "What was hard about it?"],
    sections: [
      {
        nav: "Overview",
        title: "Why we rebuilt it",
        text:
          "SmartNas 3.0 started as a modular, flexible app. Years of added products, plans and features made it drift from that structure. Inconsistencies grew, navigation got harder, and without a modern design system the app felt outdated and confusing.",
      },
      {
        nav: "Feedback",
        title: "What people told us",
        text: "The same frustrations kept coming back in reviews.",
        extra: {
          kind: "quotes",
          items: [
            {
              title: "Buried",
              text:
                "SmartNas used to be simple, but now everything feels buried.",
            },
            {
              title: "Too many steps",
              text: "Just to top up or check data usage takes 3-4 screens.",
            },
            {
              title: "Not for everyone",
              text:
                "My parents use Smart too, but they always ask me where to check their balance.",
            },
          ],
        },
      },
      {
        nav: "New home",
        title: "A home screen built around what matters",
        text:
          "Balance, plans, benefits and shortcuts come first. They’re personalised, accessible and easy to understand at a glance.",
        extra: {
          kind: "video",
          src: "/projects/smartnas/screenRecord.mp4",
          poster: "/work/smart.jpg",
          caption: "A walk through the new app",
        },
      },
      {
        nav: "Screens",
        title: "One system, every corner of the app",
        text:
          "The new design supports the full range of the business, from home internet to loyalty rewards, without feeling like separate apps.",
        extra: {
          kind: "screens",
          items: [
            { src: "/projects/smartnas/1.webp", label: "Home" },
            { src: "/projects/smartnas/5.webp", label: "Home Internet" },
            { src: "/projects/smartnas/7.webp", label: "SmartVIP" },
            { src: "/projects/smartnas/10.webp", label: "History" },
            {
              src: "/projects/smartnas/11.webp",
              label: "Service detail",
            },
            { src: "/projects/smartnas/12.webp", label: "Games" },
            { src: "/projects/smartnas/9.webp", label: "Find a shop" },
            { src: "/projects/smartnas/15.webp", label: "iOS widget" },
          ],
        },
      },
      {
        nav: "Looking back",
        title: "What stayed with me",
        text:
          "It took months of user research, design iteration, internal reviews and usability testing. This project reinforced my belief that research and iteration are what make a complex app feel simple.",
        extra: {
          kind: "links",
          items: [
            {
              href: "https://apps.apple.com/us/app/smartnas/id1205849979",
              label: "App Store",
            },
            {
              href: "https://play.google.com/store/apps/details?id=net.omobio.smartsc&hl=en",
              label: "Google Play",
            },
          ],
        },
      },
    ],
  },
  {
    id: "eccc-website",
    name: "ECCC website",
    meta: "Web design 2023",
    thumb: "/work/eccc.webp",
    title: "A tribunal’s record, open to everyone",
    lead:
      "A living historical archive for the Extraordinary Chambers in the Courts of Cambodia.",
    facts: [
      { label: "Role", value: "Web designer at Melon Rouge Agency" },
      {
        label: "Team",
        value: "Two UX/UI designers and one brand designer",
      },
      { label: "Timeline", value: "Jul to Nov 2023" },
      { label: "Result", value: "Live at eccc.gov.kh" },
    ],
    suggested: [
      "What was Viphou’s role on the ECCC website?",
      "How did Viphou handle such a sensitive subject?",
    ],
    sections: [
      {
        nav: "Overview",
        title: "Joining halfway through",
        text:
          "The brand identity and visual direction were already final when I joined. My job was to turn them into a working, interactive website that respected the weight of the content and stayed accessible to the public.",
      },
      {
        nav: "My part",
        title: "From vision to web",
        text:
          "I designed the interface components, refined the interactions, and structured pages for archives, documents and non-linear storytelling. I worked closely with the brand director and the developers to keep the tone right and the history precise.",
        extra: {
          kind: "pages",
          items: [
            {
              src: "/projects/eccc/other/2.webp",
              alt: "Four tall photographs side by side, one for each case",
              caption: "The four cases",
            },
            {
              src: "/projects/eccc/other/5.webp",
              alt: "A table of publications with search and sorting",
              caption: "Bibliography",
            },
            {
              src: "/projects/eccc/other/6.webp",
              alt: "News and resources with search and filters",
              caption: "Digital resources",
            },
            {
              src: "/projects/eccc/other/1.webp",
              alt: "A dark page about a peace learning center, with photographs",
              caption: "Support for victims",
            },
          ],
        },
      },
      {
        nav: "Stories",
        title: "Three stories, told with care",
        text:
          "The history is told as three interactive stories, alongside pages for cases, documents and archives.",
        extra: {
          kind: "videos",
          items: [
            {
              src: "/projects/eccc/khmerrouge/animation.mp4",
              poster: "/projects/eccc/khmerrouge/poster.jpg",
              caption: "Who were the Khmer Rouge?",
            },
            {
              src: "/projects/eccc/3y8m20d/animation.mp4",
              poster: "/projects/eccc/3y8m20d/poster.jpg",
              caption: "3 years, 8 months, 20 days",
            },
            {
              src: "/projects/eccc/justice/animation.mp4",
              poster: "/projects/eccc/justice/poster.jpg",
              caption: "Pursuit of justice",
            },
          ],
        },
      },
      {
        nav: "Looking back",
        title: "What stayed with me",
        text:
          "This project challenged me to balance sensitivity with function. The website is a tool for education and remembrance, and I’m proud to have helped make those stories easier to reach.",
        extra: {
          kind: "links",
          items: [{ href: "https://eccc.gov.kh/en", label: "Visit eccc.gov.kh" }],
        },
      },
    ],
  },
  {
    id: "filelog",
    name: "Filelog",
    meta: "Concept 2023",
    thumb: "/work/final.webp",
    title: "Every document, in one place",
    lead:
      "A file system concept for the Ministry of Economy and Finance, designed during my internship.",
    facts: [
      { label: "Role", value: "Web designer and developer" },
      { label: "Team", value: "Just me" },
      { label: "Timeline", value: "Jan to Jun 2023" },
      { label: "Result", value: "A complete design, handed over but not built" },
    ],
    suggested: ["What problem does Filelog solve?", "Was Filelog ever built?"],
    sections: [
      {
        nav: "Overview",
        title: "A desk full of paper",
        text:
          "Every document in the office went through one assistant, who tracked who sent it, when it arrived and where it went next. That meant scans in Google Drive, originals in folders and a log typed by hand in Google Sheets.",
      },
      {
        nav: "Idea",
        title: "One place to send, sign and track",
        text:
          "The process was slow, easy to get wrong and overwhelming. I proposed one digital system for storage, approvals and tracking, designed to grow across departments.",
      },
      {
        nav: "Components",
        title: "Building the parts first",
        text:
          "I designed a full component library, from sidebars to status badges, so every screen would speak the same language.",
        extra: {
          kind: "image",
          src: "/work/f-comp.webp",
          ratio: "1400 / 1416",
          alt: "The Filelog component library",
        },
      },
      {
        nav: "Screens",
        title: "Every size, planned",
        text: "Each screen was designed for desktop, tablet and phone.",
        extra: {
          kind: "image",
          src: "/work/f-screens.webp",
          ratio: "1600 / 1134",
          alt: "Filelog screens at each breakpoint",
        },
      },
      {
        nav: "Looking back",
        title: "What stayed with me",
        text:
          "My six-month internship ended before Filelog could be developed. I left the next intern the research and a complete blueprint to build from. It taught me to look for the slow, manual work that people have stopped noticing.",
      },
    ],
  },
];

export const getProject = (id?: string) =>
  projects.find((project) => project.id === id);

/** For people in a hurry, between the work and Play. */
export const hello = {
  // Hard spaces, so a phone breaks the line between the parts and not inside one.
  title: "Viphou is a UXUI\u00a0Designer based\u00a0in\u00a0",
  /** Over this word the mouse turns into the flag. */
  place: { name: "Cambodia", flag: "/site/flag-kh.svg" },
  more: "who also builds things",
};

export const about = {
  title: "I want to design products that make a big difference to a lot of people.",
  text: [
    "I’m a UXUI designer who also builds. What I enjoy most is design systems: the shared pieces and rules that help a whole team move faster, and make a product feel like one thing.",
    "I care just as much about where they end up: in apps people rely on every day, clear enough for anyone to use.",
    "I started out at Edemy, leading the design of a learning app for students. Today I’m at ABA Bank, and studying for a master’s in global innovation management.",
  ],
};

interface Milestone {
  when: string;
  where: string;
  role: string;
  /** Their website, and their logo for the pointer: only its shape counts. `high` is in pixels. */
  site?: { href: string; logo: string; high?: number };
}

export const jobs: Milestone[] = [
  {
    when: "Now",
    where: "ABA Bank",
    role: "UXUI designer",
    site: { href: "https://www.ababank.com/", logo: "/company/aba.svg" },
  },
  {
    when: "Dec 2023 to Apr 2025",
    where: "Smart Axiata",
    role: "Product designer",
    site: { href: "https://www.smart.com.kh/", logo: "/company/smart.svg" },
  },
  {
    when: "Jul to Nov 2023",
    where: "Melon Rouge Agency",
    role: "Web designer",
    site: { href: "https://melonrouge.asia/", logo: "/company/mra.svg" },
  },
  {
    when: "Jan to Jun 2023",
    where: "Ministry of Economy and Finance",
    role: "Designer and developer, internship",
    site: { href: "https://mef.gov.kh/", logo: "/company/mef.webp" },
  },
  {
    when: "Jan to Sep 2021",
    where: "Edemy",
    role: "UX/UI designer on Tesdopi, a learning app",
    // The site of the app: Edemy seems to have none of its own.
    site: { href: "https://tesdopi.com/", logo: "/company/edemy.svg" },
  },
];

export const education: Milestone[] = [
  {
    when: "Since Mar 2026",
    where: "National University of Management",
    role: "Master in Global Innovation Management",
    site: { href: "https://num.edu.kh/", logo: "/company/num.webp", high: 42 },
  },
];

export const contact = {
  email: "vipoopoopoo@gmail.com",
  linkedin: "https://www.linkedin.com/in/viphou-chhun-aab64b198/",
  telegram: "https://t.me/viph0u",
};
