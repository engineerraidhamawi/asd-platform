import type { Metadata } from "next";
import "@fontsource/ibm-plex-sans-arabic/400.css"
import "@fontsource/ibm-plex-sans-arabic/600.css"
import "@fontsource/ibm-plex-sans-arabic/700.css"
import "./globals.css";

export const metadata: Metadata = {
  title: "طيفا | TAYFA",
  icons:{icon:'/tayfa-symbol.svg',apple:'/tayfa-symbol.svg'},
  description: "طيفا للتقييم النمائي والكشف المبكر | TAYFA Developmental Assessment and Early Screening",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body className="antialiased bg-white text-gray-900 medical-bg" style={{ fontFamily: "'DIN Next LT Arabic','IBM Plex Sans Arabic','Segoe UI', system-ui, sans-serif" }} suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
