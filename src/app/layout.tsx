import type { Metadata } from "next";
import { Geist, Geist_Mono, Bruno_Ace_SC } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Header/Navbar";
import { ThemeProvider } from "@/context/theme-provider";
import { AuthProvider } from "@/context/AuthContext";
import { NavigationProvider } from "@/context/NavigationContext";
import { LoadingProvider } from "@/context/LoadingContext";
import { PermissionsBanner } from "@/components/PermissionsBanner";

const brunoAceSc = Bruno_Ace_SC({
    variable: "--font-bruno-sc",
    weight: "400", // Bruno Ace SC has only one weight
    subsets: ["latin"],
});

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

export const metadata: Metadata = {
    title: "Sentinel",
    description: "An AI powered reminder system",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en">
            <head>
                <link rel="manifest" href="/manifest.json" />
            </head>
            <body
                className={`${geistSans.variable} ${brunoAceSc.variable} ${geistMono.variable} antialiased bg-background`}
            >
                <AuthProvider>
                    <LoadingProvider>
                        <ThemeProvider
                            attribute="class"
                            defaultTheme="dark"
                            enableSystem
                        >
                            <NavigationProvider>
                                <header className="absolute top-0 right-0 w-full">
                                    <Navbar />
                                </header>
                                <main className="">{children}</main>
                                <PermissionsBanner />
                            </NavigationProvider>
                        </ThemeProvider>
                    </LoadingProvider>
                </AuthProvider>
                <script src="/sw-register.js" />
            </body>
        </html>
    );
}
