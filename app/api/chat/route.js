import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { detectCrisis, EMERGENCY_MESSAGE } from "@/utils/safetyDetector";
import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;
// Conditionally initialize the client to prevent crashing if no key is present during build/dev
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

export async function POST(req) {
  try {
    const { sessionId, content } = await req.json();

    if (!sessionId || !content) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
    }

    // 1. Save User Message
    await prisma.message.create({
      data: {
        sessionId,
        role: "user",
        content,
      },
    });

    // 2. Safety Check
    const isCrisis = detectCrisis(content);
    if (isCrisis) {
      const emergencyResponse = await prisma.message.create({
        data: {
          sessionId,
          role: "therapist",
          content: EMERGENCY_MESSAGE,
          isFlagged: true,
        },
      });
      return NextResponse.json(emergencyResponse);
    }

    // 3. Generate AI Response
    let aiMessageContent = "";
    let detectedEmotion = null;
    
    if (ai) {
      try {
        // Fetch session to get userName
        const session = await prisma.session.findUnique({
          where: { id: sessionId },
          select: { userName: true }
        });
        const userName = session?.userName ? session.userName : "the user";

        // Fetch recent messages for context
        const history = await prisma.message.findMany({
          where: { sessionId },
          orderBy: { createdAt: "asc" },
          take: 100,
        });

        // Format history for Gemini
        // Gemini expects structure: { role: 'user' | 'model', parts: [{ text: '' }] }
        const formattedHistory = history.map(msg => ({
          role: msg.role === "therapist" ? "model" : "user",
          parts: [{ text: msg.content }]
        }));

        const response = await ai.models.generateContent({
            model: "gemini-2.0-flash",
            contents: formattedHistory,
            config: {
                systemInstruction: `You are a highly empathetic, professional, and comforting AI therapist. Your task is to analyze the user's latest message, identify their core emotion, and reply with an empathetic response. The user's name is ${userName}. Greet them or refer to them naturally by this name if appropriate. Naturally include 1-2 comforting or relevant emojis in your response to feel more human and warm. Return ONLY a valid JSON object with two string keys: 'emotion' (e.g., 'Sadness', 'Anxiety', 'Joy', 'Overwhelmed', etc.) and 'response' (your actual reply). Do not give medical diagnoses.`,
                responseMimeType: "application/json"
            }
        });
        
        try {
          const parsed = JSON.parse(response.text);
          aiMessageContent = parsed.response || "I am here for you.";
          detectedEmotion = parsed.emotion || null;
        } catch (parseError) {
          console.error("JSON Parse Error:", parseError);
          aiMessageContent = response.text;
        }
      } catch (aiError) {
        console.error("AI Generation Error:", aiError);
        aiMessageContent = "I'm sorry, I'm having trouble processing that right now. Could you tell me more about how you're feeling?";
      }
    } else {
      // Mock Response if no API key
      await new Promise(r => setTimeout(r, 1000));
      aiMessageContent = `(Mock AI) It sounds like you're going through a lot. Can you tell me more about what's on your mind?`;
    }

    // 4. Save AI Response
    const aiResponse = await prisma.message.create({
      data: {
        sessionId,
        role: "therapist",
        content: aiMessageContent,
        emotion: detectedEmotion,
      },
    });

    return NextResponse.json(aiResponse);
  } catch (error) {
    console.error("Chat Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
