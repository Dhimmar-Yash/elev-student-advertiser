import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  getServerSession,
  SESSION_COOKIE_NAME,
} from "@/lib/serverAuth";
import { getServerStore } from "@/lib/serverStore";

export async function GET() {
  const session = getServerSession();
  return NextResponse.json({ session });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      email?: string;
      password?: string;
    };
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const store = getServerStore();

    if (
      email === "admin@studentkalender.no" &&
      password === store.adminPassword
    ) {
      const session = {
        email: "admin@studentkalender.no",
        role: "admin" as const,
        displayName: "Single Admin",
      };
      const token = createSessionToken(session);
      const res = NextResponse.json({ ok: true, session });
      res.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24,
      });
      return res;
    }

    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 }
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
