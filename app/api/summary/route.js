import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import Groq from "groq-sdk";

const apiKey = process.env.GROQ_API_KEY;
const ai = apiKey ? new Groq({ apiKey }) : null;

export async function POST(req) {
  try {
    const { sessionId } = await req.json();

    if (!sessionId) {
      return NextResponse.json({ error: "Missing sessionId" }, { status: 400 });
    }

    const messages = await prisma.message.findMany({
      where: { sessionId },
      orderBy: { createdAt: "asc" },
    });

    if (messages.length === 0) {
      return NextResponse.json({ message: "Empty session ended" });
    }

    let summary = "Session ended without a summary.";
    let copingSteps = "No coping steps generated.";

    if (ai) {
      try {
        const transcript = messages.map(m => `${m.role.toUpperCase()}: ${m.content}`).join("\n");
        const prompt = `You are an AI therapist. Summarize the following therapy session transcript in 2-3 sentences. Then, provide 2-3 actionable coping steps for the user based on their concerns.\n\nTranscript:\n${transcript}\n\nFormat your response EXACTLY like this:\nSummary: [your summary]\nCoping Steps: [your steps]`;

        const response = await ai.chat.completions.create({
            model: "llama-3.1-8b-instant",
            messages: [{ role: "user", content: prompt }]
        });
        
        const text = response.choices[0].message.content;
        const summaryMatch = text.match(/Summary:\s*(.*?)(?=Coping Steps:|$)/is);
        const copingMatch = text.match(/Coping Steps:\s*(.*)/is);

        if (summaryMatch) summary = summaryMatch[1].trim();
        if (copingMatch) copingSteps = copingMatch[1].trim();
      } catch (err) {
        console.error("AI Summary Error:", err);
      }
    } else {
      // Mock summary
      summary = "The user expressed their current feelings and we discussed some initial thoughts.";
      copingSteps = "1. Take deep breaths when feeling overwhelmed.\n2. Write down your thoughts in a journal.";
    }

    const updatedSession = await prisma.session.update({
      where: { id: sessionId },
      data: {
        summary,
        copingSteps,
      },
    });

    return NextResponse.json(updatedSession);
  } catch (error) {
    console.error("Summary Generation Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
