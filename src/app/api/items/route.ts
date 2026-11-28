
import { NextRequest, NextResponse } from "next/server";
import { createItem, getItems } from "@/lib/storage";

export const runtime = "nodejs";

// GET: Retrieve all item reports.
export async function GET(request: NextRequest) {
  try {
    const items = await getItems();

    const type = request.nextUrl.searchParams.get("type");
    const category = request.nextUrl.searchParams.get("category");
    const search = request.nextUrl.searchParams.get("search");

    let filteredItems = items;

    if (type === "lost" || type === "found") {
      filteredItems = filteredItems.filter(
        (item) => item.type === type
      );
    }

    if (category) {
      filteredItems = filteredItems.filter(
        (item) =>
          item.category.toLowerCase() === category.toLowerCase()
      );
    }

    if (search) {
      const query = search.toLowerCase();

      filteredItems = filteredItems.filter((item) =>
        `${item.title} ${item.description} ${item.location}`
          .toLowerCase()
          .includes(query)
      );
    }

    return NextResponse.json({
      success: true,
      count: filteredItems.length,
      items: filteredItems,
    });
  } catch (error) {
    console.error("GET items error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to retrieve reports." },
      { status: 500 }
    );
  }
}

// POST: Create a new lost or found report.
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      title,
      description,
      category,
      location,
      date,
      type,
      imageUrl,
    } = body;

    // Validate required fields.
    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof description !== "string" ||
      !description.trim() ||
      typeof category !== "string" ||
      !category.trim() ||
      typeof location !== "string" ||
      !location.trim() ||
      typeof date !== "string" ||
      !date.trim() ||
      !["lost", "found"].includes(type)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Please provide all required report details.",
        },
        { status: 400 }
      );
    }

    if (
      imageUrl !== undefined &&
      imageUrl !== null &&
      typeof imageUrl !== "string"
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid image URL." },
        { status: 400 }
      );
    }

    const newItem = await createItem({
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      location: location.trim(),
      date,
      type,
      ...(imageUrl ? { imageUrl } : {}),
    });

    return NextResponse.json(
      {
        success: true,
        message: "Report submitted successfully.",
        item: newItem,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST items error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to submit report." },
      { status: 500 }
    );
  }
}
