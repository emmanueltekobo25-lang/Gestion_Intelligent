import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { db } from "@/db";
import { deviceStates } from "@/db/schema";
import type { AppState } from "@/lib/dashboard";

export const dynamic = "force-dynamic";

/** Sauvegarde cloud optionnelle : l'app fonctionne intégralement sans ces routes. */
export async function GET(request: NextRequest) {
  const deviceId = request.nextUrl.searchParams.get("deviceId");
  if (!deviceId) return Response.json({ state: null });

  try {
    const [row] = await db
      .select()
      .from(deviceStates)
      .where(eq(deviceStates.deviceId, deviceId))
      .limit(1);
    return Response.json({ state: (row?.payload as AppState | undefined) ?? null, syncedAt: row?.updatedAt ?? null });
  } catch (error) {
    console.error("State read failed", error);
    return Response.json({ state: null }, { status: 200 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = (await request.json()) as { deviceId?: string; state?: AppState };
    if (!body.deviceId || !body.state) {
      return Response.json({ ok: false, error: "Requête incomplète." }, { status: 400 });
    }

    await db
      .insert(deviceStates)
      .values({
        deviceId: body.deviceId,
        displayName: body.state.profile?.name ?? "Utilisateur",
        payload: body.state,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: deviceStates.deviceId,
        set: {
          displayName: body.state.profile?.name ?? "Utilisateur",
          payload: body.state,
          updatedAt: new Date(),
        },
      });

    return Response.json({ ok: true, syncedAt: new Date().toISOString() });
  } catch (error) {
    console.error("State sync failed", error);
    return Response.json({ ok: false, error: "Synchronisation impossible." }, { status: 500 });
  }
}
