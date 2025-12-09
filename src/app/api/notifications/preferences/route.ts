import { supabaseAdmin } from "@/lib/supabase/admin";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const userId = req.headers.get("x-user-id");
  if (!userId) return new NextResponse("Unauthorized", { status: 401 });

  const preferences = await supabaseAdmin
    .from("notification_preferences")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (!preferences.data) return new NextResponse("Preferences Not found", { status: 404 });

  return new NextResponse(JSON.stringify(preferences), { status: 200 });
}

export async function POST(req: NextRequest) {
  const userId = req.headers.get("x-user-id");
  const oldPrefs = await req.json();
  if (!userId) return new NextResponse("Unauthorized", { status: 401 });

  const preferences = await supabaseAdmin
    .from("notification_preferences")
    .upsert({ ...oldPrefs, user_id: userId })
    .select("*")
    .maybeSingle();
  console.log("preferences :", preferences);
  if (!preferences)
    return new NextResponse("Preferences Not found", { status: 404 });

  return new NextResponse(JSON.stringify(preferences), { status: 200 });
}
