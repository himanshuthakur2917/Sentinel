import type { Metadata } from "next";
import { Bruno_Ace_SC } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Header/Navbar";
import { ThemeProvider } from "@/context/theme-provider";
import { AuthProvider } from "@/context/AuthContext";
import { NavigationProvider } from "@/context/NavigationContext";
import { LoadingProvider } from "@/context/LoadingContext";
import { PermissionsBanner } from "@/components/PermissionsBanner";
import Script from "next/script";

const brunoAceSc = Bruno_Ace_SC({
    weight: "400", // Bruno Ace SC has only one weight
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
                <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
            </head>
            <body
                className={` ${brunoAceSc.className} antialiased bg-background`}
            >
                <AuthProvider>
                    <LoadingProvider>
                        <ThemeProvider
                            attribute="class"
                            defaultTheme="dark"
                            enableSystem
                        >
                            <NavigationProvider>
                                <header className="fixed backdrop-blur-sm backgro top-0 right-0 w-full">
                                    <Navbar />
                                </header>
                                <main className="">{children}</main>
                                <PermissionsBanner />
                            </NavigationProvider>
                        </ThemeProvider>
                    </LoadingProvider>
                </AuthProvider>
                <Script src="/sw-register.js" strategy="afterInteractive"/>
            </body>
        </html>
    );
}
