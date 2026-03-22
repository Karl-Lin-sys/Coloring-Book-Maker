import { GoogleGenAI } from "@google/genai";

export const getAI = () => {
  // @ts-ignore
  return new GoogleGenAI({ apiKey: process.env.API_KEY || process.env.GEMINI_API_KEY });
};
