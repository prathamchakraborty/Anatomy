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

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Nav />
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
