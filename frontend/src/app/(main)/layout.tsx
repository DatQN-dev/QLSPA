import React from "react";
import Footer from "src/components/Footer/Footer";
import Header from "src/components/Header/Header";
import TopBar from "src/components/TopBar/TopBar";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <TopBar /> {/* Thêm thanh màu tím lên trên cùng */}
      <Header />
      <main>{children}</main>
      <Footer />
    </>
  );
}
