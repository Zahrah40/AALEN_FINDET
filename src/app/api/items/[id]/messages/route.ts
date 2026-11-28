
import { NextRequest, NextResponse } from "next/server";
import {
  getItemById,
  updateItem,
  deleteItem,
} from "@/lib/storage";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

// GET: Retrieve one report.
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;
    const item = await getItemById(id);

    if (!item) {
      return NextResponse.json(
        { success: false, message: "Report not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      item,
    });
  } catch (error) {
    console.error("GET item error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to retrieve report." },
      { status: 500 }
    );
  }
}

// PATCH: Update an existing report.
export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const allowedFields = [
      "title",
      "description",
      "category",
      "location",
      "date",
      "type",
      "imageUrl",
      "status",
    ];

    const updates: Record<string, unknown> = {};

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updates[field] = body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { success: false, message: "No valid updates provided." },
        { status: 400 }
      );
    }

    for (const field of [
      "title",
      "description",
      "category",
      "location",
      "date",
    ]) {
      if (
        field in updates &&
        (typeof updates[field] !== "string" ||
          !(updates[field] as string).trim())
      ) {
        return NextResponse.json(
          { success: false, message: `Invalid ${field}.` },
          { status: 400 }
        );
      }
    }

    if (
      "type" in updates &&
      updates.type !== "lost" &&
      updates.type !== "found"
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid report type." },
        { status: 400 }
      );
    }

    if (
      "status" in updates &&
      updates.status !== "active" &&
      updates.status !== "resolved"
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid report status." },
        { status: 400 }
      );
    }

    const item = await updateItem(
      id,
      updates as Parameters<typeof updateItem>[1]
    );

    if (!item) {
      return NextResponse.json(
        { success: false, message: "Report not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Report updated successfully.",
      item,
    });
  } catch (error) {
    console.error("PATCH item error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to update report." },
      { status: 500 }
    );
  }
}

// DELETE: Delete a report.
export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;
    const deleted = await deleteItem(id);

    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "Report not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Report deleted successfully.",
    });
  } catch (error) {
    console.error("DELETE item error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to delete report." },
      { status: 500 }
    );
  }
}
