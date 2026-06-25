import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(req, { params }) {
  try {
    const { id } = params;
    const body = await req.json();
    const { summary } = body;

    if (!id || typeof summary !== 'string') {
      return NextResponse.json({ error: "Invalid request parameters" }, { status: 400 });
    }

    const updatedSession = await prisma.session.update({
      where: { id },
      data: { summary },
    });

    return NextResponse.json(updatedSession, { status: 200 });
  } catch (error) {
    console.error("Error updating session:", error);
    return NextResponse.json({ error: "Failed to update session" }, { status: 500 });
  }
}
