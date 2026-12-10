import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";

export type MapAccessMode = "read" | "write";

export type MapAccessRole = "OWNER" | "EDITOR" | "VIEWER" | "PUBLIC";

export type MapAccessResult =
  | {
      ok: true;
      map: {
        id: string;
        ownerId: string;
        isPublic: boolean;
        isOwner: boolean;
        role: MapAccessRole;
      };
    }
  | {
      ok: false;
      response: NextResponse;
    };

/**
 * Verifies whether `userId` has `"read"` or `"write"` access to `mapId`.
 * - `"write"`: owner or `EDITOR` collaborator only.
 * - `"read"`: owner, any collaborator (`EDITOR` / `VIEWER`), or `map.isPublic`.
 */
export async function requireMapAccess(
  mapId: string,
  userId: string,
  mode: MapAccessMode
): Promise<MapAccessResult> {
  if (!mapId || typeof mapId !== "string") {
    return {
      ok: false,
      response: NextResponse.json({ error: "mapId required" }, { status: 400 }),
    };
  }

  const map = await prisma.map.findUnique({
    where: { id: mapId },
    select: {
      id: true,
      ownerId: true,
      isPublic: true,
      collaborators: {
        where: { userId },
        select: { role: true },
        take: 1,
      },
    },
  });

  if (!map) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Map not found" }, { status: 404 }),
    };
  }

  if (map.ownerId === userId) {
    return {
      ok: true,
      map: {
        id: map.id,
        ownerId: map.ownerId,
        isPublic: map.isPublic,
        isOwner: true,
        role: "OWNER",
      },
    };
  }

  const collabRole = map.collaborators[0]?.role ?? null;

  if (mode === "write") {
    if (collabRole === "EDITOR") {
      return {
        ok: true,
        map: {
          id: map.id,
          ownerId: map.ownerId,
          isPublic: map.isPublic,
          isOwner: false,
          role: "EDITOR",
        },
      };
    }
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  if (collabRole === "EDITOR" || collabRole === "VIEWER") {
    return {
      ok: true,
      map: {
        id: map.id,
        ownerId: map.ownerId,
        isPublic: map.isPublic,
        isOwner: false,
        role: collabRole,
      },
    };
  }

  if (map.isPublic) {
    return {
      ok: true,
      map: {
        id: map.id,
        ownerId: map.ownerId,
        isPublic: map.isPublic,
        isOwner: false,
        role: "PUBLIC",
      },
    };
  }

  return {
    ok: false,
    response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
  };
}
