"use client";

import Link from "next/link";
import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";
import { motion } from "framer-motion"; // Import thư viện hiệu ứng
import "./gioi-thieu.css";

const specialists = [
  {
    id: 1,
    name: "Diệu Linh",
    role: "Kỹ thuật thư giãn",
    image:
      "https://lichsuvietnam.org/wp-content/uploads/2025/12/hinh-anh-chan-dung-co-gai-1-768x1365.jpg",
  },
  {
    id: 2,
    name: "Mỹ Tâm",
    role: "Chuyên gia chăm sóc da",
    image:
      "https://tiemanhsky.com/wp-content/uploads/2020/02/PHUS9338-Edita-1-845x1024.jpg",
  },
  {
    id: 3,
    name: "Phương Uyên",
    role: "Massage trị liệu",
    image:
      "https://lichsuvietnam.org/wp-content/uploads/2025/12/hinh-anh-chan-dung-co-gai-2-683x1024.jpg",
  },
  {
    id: 4,
    name: "Mỹ Trinh",
    role: "Tư vấn trải nghiệm khách hàng",
    image:
      "https://lichsuvietnam.org/wp-content/uploads/2025/12/hinh-anh-chan-dung-co-gai-3-768x1023.jpg",
  },
];

const values = [
  {
    title: "Không gian thư giãn",
    description:
      "Thiết kế nhẹ nhàng, tinh tế, mang lại cảm giác dễ chịu ngay từ khi bạn bước vào.",
  },
  {
    title: "Liệu trình chuyên sâu",
    description:
      "Dịch vụ được xây dựng phù hợp với nhu cầu chăm sóc sắc đẹp hiện đại và an toàn.",
  },
  {
    title: "Đội ngũ tận tâm",
    description:
      "Chuyên viên có kinh nghiệm, luôn lắng nghe và tư vấn kỹ lưỡng cho từng khách hàng.",
  },
  {
    title: "Đặt lịch thuận tiện",
    description:
      "Hệ thống đặt lịch nhanh chóng, dễ thao tác, giúp khách hàng chủ động thời gian.",
  },
];

// Các cấu hình hiệu ứng mượt mà
const fadeInUp = {
  hidden: { opacity: 0, y: 40 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.8, ease: "easeOut" as const },
  },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.2 },
  },
};

export default function GioiThieuPage() {
  return (
    <>
      <Header hasTopbar={false} />

      <main className="spa-about-page">
        {/* HERO SECTION */}
        <section className="spa-about-hero">
          <div className="spa-about-hero__overlay">
            <motion.div
              className="spa-container spa-about-hero__content"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1 }}
            >
              <h1>Giới Thiệu</h1>
              <div className="spa-about-breadcrumb">
                <Link href="/">Trang Chủ</Link>
                <span className="separator"></span>
                <span>Giới Thiệu</span>
              </div>
            </motion.div>
          </div>
        </section>

        {/* INTRO SECTION VỚI VIDEO */}
        <section className="spa-about-intro">
          <div className="spa-container spa-about-intro__grid">
            {/* Cột Video bên trái */}
            <motion.div
              className="spa-about-intro__video-wrapper"
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.8 }}
            >
              <div className="video-decoration-box"></div>
              <video
                src="videos/about-spa.mp4"
                autoPlay
                loop
                muted
                playsInline
                className="spa-about-video"
              />
            </motion.div>

            {/* Cột Nội dung bên phải */}
            <motion.div
              className="spa-about-intro__content"
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-100px" }}
            >
              <motion.span variants={fadeInUp} className="spa-section-label">
                Câu chuyện của SpaAsp
              </motion.span>
              <motion.h2 variants={fadeInUp}>
                Đánh Thức Vẻ Đẹp & Sự Thư Thái Bên Trong Bạn
              </motion.h2>
              <motion.p variants={fadeInUp}>
                SpaAsp là không gian chăm sóc sắc đẹp và thư giãn được xây dựng
                với mong muốn mang lại cho khách hàng những trải nghiệm nhẹ
                nhàng, tinh tế và chuyên nghiệp nhất.
              </motion.p>
              <motion.p variants={fadeInUp}>
                Chúng tôi tập trung vào chất lượng dịch vụ, sự thoải mái trong
                từng liệu trình. Mỗi buổi chăm sóc không chỉ là làm đẹp mà còn
                là khoảng thời gian để bạn chữa lành và tái tạo năng lượng.
              </motion.p>

              <motion.div
                variants={fadeInUp}
                className="spa-about-intro__stats"
              >
                <div className="spa-about-stat">
                  <strong>10+</strong>
                  <span>Năm kinh nghiệm</span>
                </div>
                <div className="spa-about-stat">
                  <strong>50+</strong>
                  <span>Liệu trình</span>
                </div>
                <div className="spa-about-stat">
                  <strong>1K+</strong>
                  <span>Khách hàng</span>
                </div>
              </motion.div>

              <motion.div variants={fadeInUp}>
                <Link href="/dich-vu" className="spa-about-btn">
                  Khám phá dịch vụ
                </Link>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* VALUES SECTION */}
        <section className="spa-about-values">
          <div className="spa-container">
            <motion.div
              className="spa-section-head"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <span className="spa-section-label">Giá trị cốt lõi</span>
              <h2>Tại Sao Khách Hàng Chọn SpaAsp?</h2>
            </motion.div>

            <motion.div
              className="spa-about-values__grid"
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
            >
              {values.map((item) => (
                <motion.article
                  key={item.title}
                  className="spa-about-valueCard"
                  variants={fadeInUp}
                  whileHover={{
                    y: -10,
                    boxShadow: "0px 15px 30px rgba(0,0,0,0.08)",
                  }}
                >
                  <div className="spa-about-valueCard__icon">✧</div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </motion.article>
              ))}
            </motion.div>
          </div>
        </section>

        {/* TEAM SECTION */}
        <section className="spa-about-team">
          <div className="spa-container">
            <motion.div
              className="spa-section-head"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <span className="spa-section-label">
                Chuyên gia của chúng tôi
              </span>
              <h2>Những Đôi Bàn Tay Tận Tâm</h2>
            </motion.div>

            <motion.div
              className="spa-about-team__grid"
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
            >
              {specialists.map((item) => (
                <motion.article
                  key={item.id}
                  className="spa-about-teamCard"
                  variants={fadeInUp}
                  whileHover={{ y: -10 }}
                >
                  <div className="spa-about-teamCard__imageWrap">
                    <img src={item.image} alt={item.name} />
                  </div>
                  <div className="spa-about-teamCard__content">
                    <h3>{item.name}</h3>
                    <span>{item.role}</span>
                  </div>
                </motion.article>
              ))}
            </motion.div>
          </div>
        </section>

        {/* CTA SECTION */}
        <section className="spa-about-cta">
          <motion.div
            className="spa-container spa-about-cta__box"
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <div className="cta-content">
              <span className="spa-section-label text-white">BẮT ĐẦU NGAY</span>
              <h2>Sẵn sàng tận hưởng liệu trình thư giãn?</h2>
              <p>Hãy để chúng tôi chăm sóc bạn từ những điều nhỏ nhất.</p>
            </div>
            <Link
              href="/dat-lich"
              className="spa-about-btn spa-about-btn--light"
            >
              Đặt lịch ngay
            </Link>
          </motion.div>
        </section>
      </main>

      <Footer />
    </>
  );
}
