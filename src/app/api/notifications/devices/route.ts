import { supabaseAdmin } from "@/lib/supabase/admin";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {

    const userId = request.headers.get("x-user-id");
    
    const {data,error} = await supabaseAdmin.from("user_devices")
    .select("*")
    .eq("user_id", userId)

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    if (!data) return NextResponse.json({ error: "Device not found" }, { status: 404 });

    return NextResponse.json(data);

}