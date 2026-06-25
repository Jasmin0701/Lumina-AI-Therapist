import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;
console.log("API Key present:", !!apiKey);

const ai = new GoogleGenAI({ apiKey });

async function run() {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: "Hello",
    });
    console.log("Response:", response.text);
  } catch (error) {
    console.error("Error with gemini-2.0-flash:", error);
    try {
      const response = await ai.models.generateContent({
        model: "gemini-1.5-flash",
        contents: "Hello",
      });
      console.log("Response with gemini-1.5-flash:", response.text);
    } catch (e2) {
      console.error("Error with gemini-1.5-flash:", e2);
    }
  }
}

run();
