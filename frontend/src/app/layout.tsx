// app/layout.tsx
import FloatingContact from "src/components/FloatingContact/FloatingContact";
import "./globals.css";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body suppressHydrationWarning={true}>
        {children}
        <FloatingContact />
      </body>
    </html>
  );
}
