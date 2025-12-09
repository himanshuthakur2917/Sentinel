import { NextRequest, NextResponse } from "next/server";
import { deleteNullUserDevice, deleteTokenUserDevice, upsertUserDevice } from "@/lib/firebase/db";

/**
 * Helper to detect browser from user agent
 */
function getBrowserFromUserAgent(userAgent: string): string {
  if (userAgent.includes("Chrome")) return "Chrome";
  if (userAgent.includes("Firefox")) return "Firefox";
  if (userAgent.includes("Safari")) return "Safari";
  if (userAgent.includes("Edge")) return "Edge";
  if (userAgent.includes("Opera")) return "Opera";
  return "Unknown";
}

/**
 * Helper to detect device type from user agent
 */
function getDeviceType(userAgent: string): string {
  if (/mobile/i.test(userAgent)) return "mobile";
  if (/tablet/i.test(userAgent)) return "tablet";
  return "desktop";
}

/**
 * Register FCM token for a user
 * Stores device information in user_devices table
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { token, userId } = body;


    // Extract device information
    const userAgent = req.headers.get("user-agent") || "";
    const browser = getBrowserFromUserAgent(userAgent);
    const deviceType = getDeviceType(userAgent);

    // Get IP address (handle various proxy headers)
    const ipAddress =
      req.headers.get("x-forwarded-for")?.split(",")[0] ||
      req.headers.get("x-real-ip") ||
      "unknown";

    console.log(
      `[FCM Register] Registering token for user: ${
        userId || "anonymous"
      }, device: ${deviceType}, browser: ${browser}`
    );

    await deleteNullUserDevice(userId);

    // Store in database
    const device = await upsertUserDevice({
      userId: userId || null,
      fcmToken: token,
      deviceType,
      browser,
      ipAddress,
    });

    return NextResponse.json({
      success: true,
      message: "FCM token registered successfully",
      deviceId: device.id,
    });
    
  } catch (error) {
    console.error("[FCM Register] Error:", error);
    return NextResponse.json(
      {
        error: "Failed to register FCM token",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const body = await req.json();
    const { token, userId } = body;

    // Extract device information
    const userAgent = req.headers.get("user-agent") || "";
    const browser = getBrowserFromUserAgent(userAgent);
    const deviceType = getDeviceType(userAgent);

    // Get IP address (handle various proxy headers)
    const ipAddress =
      req.headers.get("x-forwarded-for")?.split(",")[0] ||
      req.headers.get("x-real-ip") ||
      "unknown";

    console.log(
      `[FCM Register] Removing token for user: ${
        userId || "anonymous"
      }, device: ${deviceType}, browser: ${browser}`
    );

    await deleteTokenUserDevice(token);

    // Store in database
    const device = await upsertUserDevice({
      userId: userId || null,
      fcmToken: null,
      deviceType,
      browser,
      ipAddress,
    });

    

    return NextResponse.json({
      success: true,
      message: "FCM token removed successfully",
      deviceId: device.id,
    });
    
  } catch (error) {
    console.error("[FCM Register] Error:", error);
    return NextResponse.json(
      {
        error: "Failed to remove FCM token",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
