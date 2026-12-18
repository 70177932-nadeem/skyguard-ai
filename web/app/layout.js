// Root layout that loads self-hosted Plus Jakarta Sans and sets global SkyGuard AI metadata.
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata = {
  title: "SkyGuard AI | Drone Flight Health Predictor",
  description:
    "Predict drone motor and battery faults from flight telemetry with a machine learning model.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background font-sans text-text">
        {children}
      </body>
    </html>
  );
}
