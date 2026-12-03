import "./globals.css";
import Nav from "@/components/Nav";

export const metadata = {
  title: "AnatomyCBT",
  description: "Practice anatomy MCQs in a timed CBT format",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

// Runs before first paint so the saved theme never flashes.
const themeScript = `(function(){var e=document.documentElement;try{var m=localStorage.getItem('theme')||'system';var a=localStorage.getItem('accent')||'red';var d=m==='system'?(window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):m;e.dataset.theme=d;e.dataset.accent=a;}catch(x){e.dataset.theme='dark';e.dataset.accent='red';}})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Nav />
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
