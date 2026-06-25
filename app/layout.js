import "./globals.css";
import Providers from "@/components/Providers";

export const metadata = {
  title: "Lumina | AI Therapist Agent",
  description: "A calming space for empathetic conversations and mental well-being support.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
