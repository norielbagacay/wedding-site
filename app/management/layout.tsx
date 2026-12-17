import type { Metadata } from "next";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "Management",
  robots: { index: false, follow: false },
};

/** `admin` switches on the shadcn/ui styles in globals.css. */
export default function ManagementLayout({ children }: LayoutProps<"/management">) {
  return (
    <div className="admin min-h-dvh">
      {children}
      <Toaster theme="light" position="top-center" richColors closeButton />
    </div>
  );
}
