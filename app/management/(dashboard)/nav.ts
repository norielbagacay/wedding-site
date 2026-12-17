import { FileText, Users, type LucideIcon } from "lucide-react";

export const NAV: { href: string; title: string; description: string; icon: LucideIcon }[] = [
  {
    href: "/management",
    title: "Content",
    description: "Edit what guests read on the invitation. Changes go live as soon as you save.",
    icon: FileText,
  },
  {
    href: "/management/rsvps",
    title: "RSVPs",
    description: "Everyone who has replied, newest first.",
    icon: Users,
  },
];
