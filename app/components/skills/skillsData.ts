import type { ComponentType } from "react";
import { Accessibility, MonitorSmartphone, MousePointerClick, PenTool, Smartphone } from "lucide-react";
import {
  SiAndroidstudio,
  SiBootstrap,
  SiCss3,
  SiFigma,
  SiFirebase,
  SiGit,
  SiHtml5,
  SiJavascript,
  SiMysql,
  SiNextdotjs,
  SiPhp,
  SiReact,
  SiTypescript,
} from "react-icons/si";
import { FaJava } from "react-icons/fa";
import { VscVscode } from "react-icons/vsc";

export type SkillCategory = { id: string; name: string };

export type Skill = {
  id: string;
  name: string;
  category: string;
  Icon: ComponentType<{ className?: string; size?: number; "aria-hidden"?: boolean }>;
};

/*
 * Only skills Sadeesha already states on her site — nothing new is claimed:
 *  - Design: her Services ("UI | UX Design", "Mobile App Design"), her About text
 *    ("Figma") and About highlights ("Interactive Prototypes", "Responsive Design",
 *    "Accessibility-First").
 *  - Frontend: About ("HTML, CSS, JavaScript") and her Dev Stack (TypeScript, React,
 *    Next.js, Bootstrap).
 *  - Backend & Data: her Dev Stack (Firebase, MySQL) and her project descriptions
 *    (Java: Tranquil Terrace, KiddieKart, Re-Book; PHP: Cute & Cozy).
 *  - Tools: her Dev Stack tool marquee (VS Code, Git, Android Studio).
 */
export const CATEGORIES: SkillCategory[] = [
  { id: "design", name: "Design" },
  { id: "frontend", name: "Frontend" },
  { id: "backend", name: "Backend & Data" },
  { id: "tools", name: "Tools" },
];

export const SKILLS: Skill[] = [
  { id: "uiux", name: "UI | UX Design", category: "design", Icon: PenTool },
  { id: "html", name: "HTML", category: "frontend", Icon: SiHtml5 },
  { id: "firebase", name: "Firebase", category: "backend", Icon: SiFirebase },
  { id: "figma", name: "Figma", category: "design", Icon: SiFigma },
  { id: "css", name: "CSS", category: "frontend", Icon: SiCss3 },
  { id: "vscode", name: "VS Code", category: "tools", Icon: VscVscode },
  { id: "prototypes", name: "Interactive Prototypes", category: "design", Icon: MousePointerClick },
  { id: "javascript", name: "JavaScript", category: "frontend", Icon: SiJavascript },
  { id: "mysql", name: "MySQL", category: "backend", Icon: SiMysql },
  { id: "responsive", name: "Responsive Design", category: "design", Icon: MonitorSmartphone },
  { id: "typescript", name: "TypeScript", category: "frontend", Icon: SiTypescript },
  { id: "git", name: "Git", category: "tools", Icon: SiGit },
  { id: "a11y", name: "Accessibility-First", category: "design", Icon: Accessibility },
  { id: "react", name: "React", category: "frontend", Icon: SiReact },
  { id: "java", name: "Java", category: "backend", Icon: FaJava },
  { id: "mobile", name: "Mobile App Design", category: "design", Icon: Smartphone },
  { id: "nextjs", name: "Next.js", category: "frontend", Icon: SiNextdotjs },
  { id: "php", name: "PHP", category: "backend", Icon: SiPhp },
  { id: "android", name: "Android Studio", category: "tools", Icon: SiAndroidstudio },
  { id: "bootstrap", name: "Bootstrap", category: "frontend", Icon: SiBootstrap },
];

export const categoryName = (id: string) => CATEGORIES.find((c) => c.id === id)?.name ?? "";
