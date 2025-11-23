"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { User } from "@supabase/supabase-js";
import DashboardHome from "@/components/dashboard/dashboard-home";

export default function DashboardPage() {
    const supabase = createClient();
    const router = useRouter();
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);


   useEffect(() => {
    const fetchUser = async () => {
        try {
            const {
                data: { user },
            } = await supabase.auth.getUser();

            if (!user) {
                router.push("/login");
            } else {
                setUser(user);
            }
        } catch (error) {
            console.error("Error fetching user:", error);
            router.push("/login");
        } finally {
            setLoading(false);
        }
    };

    fetchUser();
}, [router]);


    return (
        <div className="flex flex-1 flex-col relative overflow-hidden">
                <DashboardHome />
            </div>
    );
}