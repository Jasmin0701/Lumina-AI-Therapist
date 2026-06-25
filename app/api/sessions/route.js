import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function POST(req) {
  try {
    const sessionAuth = await getServerSession(authOptions);
    const body = await req.json();
    const { isAnonymous, userName } = body;

    const data = {
      isAnonymous: isAnonymous || !sessionAuth?.user?.id,
    };
    if (sessionAuth?.user?.id) data.userId = sessionAuth.user.id;
    if (userName) data.userName = userName;

    const newSession = await prisma.session.create({ data });

    return NextResponse.json(newSession, { status: 201 });
  } catch (error) {
    console.error("Error creating session:", error);
    return NextResponse.json({ error: "Failed to create session" }, { status: 500 });
  }
}

export async function GET(req) {
  try {
    const url = new URL(req.url);
    const idsParam = url.searchParams.get('ids');

    if (idsParam) {
      const ids = idsParam.split(',');
      const sessions = await prisma.session.findMany({
        where: { id: { in: ids } },
        orderBy: { createdAt: 'desc' }
      });
      return NextResponse.json(sessions);
    }

    const sessionAuth = await getServerSession(authOptions);
    if (!sessionAuth?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const sessions = await prisma.session.findMany({
      where: { userId: sessionAuth.user.id },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(sessions);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch sessions" }, { status: 500 });
  }
}
