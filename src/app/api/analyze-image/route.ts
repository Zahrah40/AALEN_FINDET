
import { NextRequest, NextResponse } from "next/server";
import { analyzeItemImage } from "@/lib/ai";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const { imageBase64 } = body;

    if (
      typeof imageBase64 !== "string" ||
      !imageBase64.startsWith("data:image/") ||
      imageBase64.length > 10_000_000
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Please provide a valid image under the size limit.",
        },
        { status: 400 }
      );
    }

    const analysis = await analyzeItemImage(imageBase64);

    return NextResponse.json({
      success: true,
      message: "Image analysed successfully.",
      analysis,
    });

  } catch (error) {
    console.error("Image analysis error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to analyse the image.",
      },
      { status: 500 }
    );
  }
}
