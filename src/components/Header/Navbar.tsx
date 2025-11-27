"use client";
import React, { useEffect, useState } from "react";
import { Skiper58, TextRoll } from "../ui/skiper-ui/skiper58";
import { usePathname, useRouter } from "next/navigation";
import sentinelLogo from "@/assests/logo/sentinel-logo.png";
import Image from "next/image";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    Promise.resolve().then(() => setIsOpen(false));
  }, [pathname]);

  if (pathname !== "/") return null;

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  return (
    <div className={`w-full h-16 ${isOpen ? "w-screen h-screen" : ""}`}>
      <div className="w-full h-16  px-10 flex justify-between items-center">
        <div className="Left flex items-center   relative h-full">
          <div className="h-10 w-10">
              <Image alt="" width={50} height={50} src={sentinelLogo}/>
          </div>
          <h1 className="font-(var(--font-bruno)) text-3xl ">entinel</h1>
        </div>
        <div className={`${isOpen ? "absolute z-9999 top-1 right-10" : ""}`}>
          <button
            onClick={toggleMenu}
            className="relative z-50 flex justify-center items-center w-14 h-14 rounded-l transition-colors backdrop-blur-sm"
            aria-label={isOpen ? "Close menu" : "Open menu"}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="30"
              height="24"
              viewBox="0 0 30 24"
              fill="none"
              stroke="white"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="overflow-visible"
            >
              {/* Upper Line */}
              <line
                x1="0"
                y1="8"
                x2="30"
                y2="8"
                className="origin-center transition-all duration-300 ease-in-out"
                style={{
                  transform: isOpen
                    ? "rotate(45deg) translateY(4px)"
                    : "rotate(0deg) translateY(0px)",
                }}
              />
              {/* Lower Line */}
              <line
                x1="0"
                y1="16"
                x2="30"
                y2="16"
                className="origin-center transition-all duration-300 ease-in-out"
                style={{
                  transform: isOpen
                    ? "rotate(-45deg) translateY(-4px)"
                    : "rotate(0deg) translateY(0px)",
                }}
              />
            </svg>
          </button>
        </div>
      </div>
      {isOpen && (
        <div className="absolute top-0 right-0 w-full h-screen z-999">
          <Skiper58 />
        </div>
      )}
    </div>
  );
};

export default Navbar;
