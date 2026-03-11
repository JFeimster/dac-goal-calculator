import { NextRequest, NextResponse } from "next/server";
import { runCalculator, sanitizeInput } from "../../../lib/calculator";

export async function POST(request: NextRequest) {
  try {
    const raw = await request.json();
    const input = sanitizeInput(raw);
    const result = runCalculator(input);
    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Invalid calculation request.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}