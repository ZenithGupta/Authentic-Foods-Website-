import { NextRequest, NextResponse } from "next/server";
import { getR2Config, getObject, sanitizeKey } from "@/lib/storage/r2";

/**
 * Serves images stored in R2 when no public CDN URL (R2_PUBLIC_URL) is configured.
 * GET-only, path-traversal-safe. Streams the object with its content type.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ key: string[] }> }
) {
  try {
    const { key: segments } = await params;
    const key = sanitizeKey(segments.join("/"));

    if (!key) {
      return new NextResponse("Invalid key", { status: 400 });
    }

    if (!getR2Config().configured) {
      return new NextResponse("R2 storage is not configured", { status: 500 });
    }

    const object = await getObject(key);

    if (!object.Body) {
      return new NextResponse("Not found", { status: 404 });
    }

    const headers = new Headers();
    const contentType = object.ContentType || "application/octet-stream";
    headers.set("Content-Type", contentType);
    headers.set("Cache-Control", "public, max-age=86400");
    if (object.ETag) headers.set("ETag", object.ETag);

    // Convert S3 ReadableStream to a web ReadableStream for the response
    const stream = object.Body as unknown as import("stream").Readable;
    const webStream = new ReadableStream({
      start(controller) {
        stream.on("data", (chunk) => controller.enqueue(chunk));
        stream.on("end", () => controller.close());
        stream.on("error", (err) => controller.error(err));
      },
      cancel() {
        stream.destroy();
      },
    });

    return new NextResponse(webStream as any, { headers });
  } catch (error: any) {
    if (error?.name === "NoSuchKey") {
      return new NextResponse("Not found", { status: 404 });
    }
    console.error("[R2 Image Proxy Error]", error);
    return new NextResponse("Failed to load image", { status: 500 });
  }
}
