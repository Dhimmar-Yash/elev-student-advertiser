import type { Metadata } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "./globals.css";
import { CRMProvider } from "@/context/CRMContext";
import { AppGate } from "@/components/layout/AppGate";

export const metadata: Metadata = {
  title: "Studentkalender & Elevkalender – Advertisement CRM",
  description:
    "Advertisement CRM Prototype for Studentkalender & Elevkalender across Instagram, Facebook, Snapchat, and TikTok",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans bg-[#F3F6FB] text-[#17243B] min-h-screen">
        <CRMProvider>
          <AppGate>{children}</AppGate>
        </CRMProvider>
      </body>
    </html>
  );
}
