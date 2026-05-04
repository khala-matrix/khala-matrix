import { NextRequest, NextResponse } from "next/server";

function decodeItem(item: string): string {
  try {
    return decodeURIComponent(item);
  } catch {
    return item;
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ item: string }> },
) {
  const { item } = await context.params;
  const payload = (await request.json().catch(() => null)) as
    | { name?: unknown }
    | null;
  const name = typeof payload?.name === "string" ? payload.name.trim() : "";

  if (!name) {
    return NextResponse.json(
      { error: "name is required" },
      { status: 400 },
    );
  }

  return NextResponse.json({
    previousName: decodeItem(item),
    name,
  });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ item: string }> },
) {
  const { item } = await context.params;

  return NextResponse.json({
    deleted: true,
    name: decodeItem(item),
  });
}
