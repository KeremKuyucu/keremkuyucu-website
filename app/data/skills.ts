import type { IconType } from "react-icons";
import {
  SiC,
  SiCplusplus,
  SiDart,
  SiFirebase,
  SiFlutter,
  SiNextdotjs,
  SiNodedotjs,
  SiPostgresql,
  SiPython,
  SiSupabase,
  SiTypescript,
  SiVercel,
} from "react-icons/si";

export interface SkillItem {
  name: string;
  icon: IconType;
}

export const skills: SkillItem[] = [
  { name: "Flutter", icon: SiFlutter },
  { name: "Dart", icon: SiDart },
  { name: "C++", icon: SiCplusplus },
  { name: "C", icon: SiC },
  { name: "Next.js", icon: SiNextdotjs },
  { name: "TypeScript", icon: SiTypescript },
  { name: "Python", icon: SiPython },
  { name: "Node.js", icon: SiNodedotjs },
  { name: "PostgreSQL", icon: SiPostgresql },
  { name: "Supabase", icon: SiSupabase },
  { name: "Firebase", icon: SiFirebase },
  { name: "Vercel", icon: SiVercel },
];
