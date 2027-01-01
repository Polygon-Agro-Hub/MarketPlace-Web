import { NextResponse } from "next/server";

const SHOUTOUT_VERIFY_URL = "https://api.getshoutout.com/otpservice/verify";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const apiKey =
      process.env.SHOUTOUT_API_KEY || process.env.NEXT_PUBLIC_SHOUTOUT_API_KEY;

    const payload = {
      code: String(body?.code ?? ""),
      referenceId: String(body?.referenceId ?? ""),
    };
    // console.log("VERIFY payload ->", payload);

    const response = await fetch(SHOUTOUT_VERIFY_URL, {
      method: "POST",
      headers: {
        Authorization: `Apikey ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => null);
    // console.log("VERIFY response ->", response.status, data);

    return NextResponse.json(data ?? {}, { status: response.status });
  } catch (error: any) {
    return NextResponse.json(
      { message: error?.message || "Failed to proxy ShoutOut verify request" },
      { status: 500 },
    );
  }
}