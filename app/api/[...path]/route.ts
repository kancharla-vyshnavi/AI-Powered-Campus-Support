import { NextRequest, NextResponse } from "next/server";
import { handleApiRequest } from "@/lib/unicare-backend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function routeRequest(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await context.params;
  const apiPath = `/api/${(segments || []).join("/")}`;
  let body: Record<string, unknown> = {};

  if (req.method !== "GET" && req.method !== "HEAD") {
    const text = await req.text();
    if (text) {
      try {
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed === "object") body = parsed;
      } catch {
        return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
      }
    }
  }

  const result = await handleApiRequest(req.method, apiPath, req.nextUrl.searchParams, req.headers, body);

  if (result.binary) {
    const hdrs = new Headers({
      "Content-Type": result.binary.contentType,
      "Cache-Control": "no-store",
      ...(result.headers || {}),
    });
    if (result.binary.filename) {
      hdrs.set("Content-Disposition", `attachment; filename="${result.binary.filename}"`);
    }
    return new NextResponse(Buffer.from(result.binary.data), { status: result.status, headers: hdrs });
  }

  const res = NextResponse.json(result.json ?? {}, { status: result.status });
  res.headers.set("Cache-Control", "no-store");
  if (result.headers) {
    for (const [k, v] of Object.entries(result.headers)) {
      res.headers.set(k, v);
    }
  }
  return res;
}

export const GET = routeRequest;
export const POST = routeRequest;
export const PUT = routeRequest;
export const DELETE = routeRequest;
