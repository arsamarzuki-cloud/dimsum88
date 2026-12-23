import "@fontsource-variable/plus-jakarta-sans/index.css";
import "lenis/dist/lenis.css";
import "./globals.css";
import "./design.css";
import { Toaster } from "sonner";
export const metadata = {
  title: "Dimsum 88@ • Lubuklinggau",
  description: "Pilih dimsum favoritmu dan pesan langsung.",
};
export const viewport = { viewportFit: "cover", themeColor: "#faf9f7" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        {children}
        <Toaster position="top-center" duration={2000} />
      </body>
    </html>
  );
}
