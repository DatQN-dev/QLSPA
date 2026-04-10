"use client";

import React from "react";
import { FaFacebookF, FaTwitter, FaInstagram, FaLinkedinIn } from "react-icons/fa";
import { FiMapPin, FiPhoneCall, FiMail } from "react-icons/fi";
import "./TopBar.css";

export default function TopBar() {
  return (
    <div className="topbar">
      {/* VÒNG KIM CÔ CHỐNG TRÀN */}
      <div className="topbar__container">
        <div className="topbar__wrap">
          
          <div className="topbar__left">
            <span className="topbar__item">
              <FiMapPin /> <span>Find A Location</span>
            </span>
            
            <a href="tel:0333953162" className="topbar__item">
              <FiPhoneCall /> <span>0333953162</span>
            </a>
            
            <a href="mailto:ntdat121164@gmail.com" className="topbar__item">
              <FiMail /> <span>ntdat121164@gmail.com</span>
            </a>
          </div>

          <div className="topbar__right">
            <a href="#" className="topbar__icon" aria-label="Facebook"><FaFacebookF /></a>
            <a href="#" className="topbar__icon" aria-label="Twitter"><FaTwitter /></a>
            <a href="#" className="topbar__icon" aria-label="Instagram"><FaInstagram /></a>
            <a href="#" className="topbar__icon" aria-label="LinkedIn"><FaLinkedinIn /></a>
          </div>

        </div>
      </div>
    </div>
  );
}