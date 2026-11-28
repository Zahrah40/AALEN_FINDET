
import { NextRequest, NextResponse } from "next/server";
import { getItemById, getItems } from "@/lib/storage";
import { findMatches } from "@/lib/matching";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const itemId = request.nextUrl.searchParams.get("itemId");

    if (!itemId) {
      return NextResponse.json(
        {
          success: false,
          message: "Please provide an item ID.",
        },
        { status: 400 }
      );
    }

    const lostItem = await getItemById(itemId);

    if (!lostItem) {
      return NextResponse.json(
        { success: false, message: "Report not found." },
        { status: 404 }
      );
    }

    if (lostItem.type !== "lost") {
      return NextResponse.json(
        {
          success: false,
          message: "Matching currently starts with lost-item reports.",
        },
        { status: 400 }
      );
    }

    if (lostItem.status !== "active") {
      return NextResponse.json(
        {
          success: false,
          message: "This report is no longer active.",
        },
        { status: 400 }
      );
    }

    const allItems = await getItems();

    const activeItems = allItems.filter(
      item => item.status === "active"
    );

    const matches = findMatches(
      lostItem,
      activeItems,
      30
    );

    return NextResponse.json({
      success: true,
      message: matches.length
        ? "Potential matches found."
        : "No potential matches found.",
      count: matches.length,
      matches,
    });

  } catch (error) {
    console.error("Matching error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to find potential matches.",
      },
      { status: 500 }
    );
  }
}
