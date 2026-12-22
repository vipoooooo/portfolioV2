import type { Project } from "../types/project.types";

export const projects: Project[] = [
  {
    id: "billzone",
    active: false,
    title: "Centralize Profile in BillZone",
    client: "ABA Bank",
    date: "Jan 01, 2026",
    description:
      "System that unifies all merchant profiles such as Bill payment, Mini-app, Storefront & GiftVoucher into one streamlined platform.",
    image: "/projects/centralize/thumbnail.webp",
    badge: "UNLOCK SOON",
    color: "#FC6B6A",
  },
  {
    id: "smartnas",
    active: true,
    title: "SmartNas 4.0",
    client: "Smart Axiata",
    date: "June 12, 2025",
    description:
      "A ground-up redesign, crafted for users of all ages, combining accessibility, personalization, and ergonomic design.",
    image: "/projects/smartnas/smartnas.webp",
    color: "#30D158",
    details: {
      role: "Product Designer",
      team: "Customer Experience & Digital Touchpoint",
      duration: "Dec 2023 - Apr 2025",
      overview:
        "Complete redesign of SmartNas mobile application focusing on user experience and modern design principles.",
      challenge:
        "Previous version had poor accessibility, confusing navigation, and outdated visual design that frustrated users.",
      solution:
        "User-centered design with improved accessibility features, intuitive interface, and personalized user experiences.",
    },
  },
  {
    id: "eccc-website",
    active: true,
    title: "ECCC Website: Timeless Design",
    client: "Melon Rouge Agency",
    date: "May 01, 2024",
    description:
      "A platform for transparency, public awareness, and historical record of the ECCC's judicial process.",
    image: "/projects/eccc/thumbnail.webp",
    color: "#64C0FE",
    details: {
      role: "Web Designer",
      team: "2 UXUI & 1 Brand Designer",
      duration: "5 months (Jul-Nov 2023)",
      overview:
        "Official website for the Extraordinary Chambers in the Courts of Cambodia, providing public access to judicial records.",
      challenge:
        "Complex legal information needed to be accessible to the general public while maintaining professional credibility.",
      solution:
        "Clear information architecture with bilingual support, comprehensive document management, and accessible design.",
    },
  },
  {
    id: "filelog",
    active: true,
    title: "Filelog",
    client: "Ministry of Economy & Finance",
    date: "May 27, 2023",
    description:
      "Centralized file management system for government operations with advanced tracking and collaboration features.",
    image: "/projects/filelog/filelog.webp",
    color: "#CD39FF",
    details: {
      role: "Web Designer & Developer",
      team: "Only me",
      duration: "6 Months (Jan-Jun 2023)",
      overview:
        "Centralized file management system for government operations with advanced tracking and collaboration features.",
      challenge:
        "Legacy systems with poor file tracking, no collaboration features, and inefficient document workflows.",
      solution:
        "Modern cloud-based solution with advanced search, version control, and seamless collaboration capabilities.",
    },
  },
];

export const clients = [
  { name: "ministry", logo: "/company/mef.svg" },
  { name: "aba", logo: "/company/aba.svg" },
  { name: "smart", logo: "/company/smart.svg" },
  { name: "melonagency", logo: "/company/mra.svg" },
  { name: "edemy", logo: "/company/edemy.svg" },
];
