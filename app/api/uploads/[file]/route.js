import { NextResponse } from "next/server";
import { readUploadFile, uploadContentType } from "@/app/lib/files";

export const dynamic = "force-dynamic";

const SAFE_NAME = /^[A-Za-z0-9._-]+$/;

export async function GET(_request, { params }) {
  const { file } = await params;
  if (!file || !SAFE_NAME.test(file) || file.includes("..")) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const data = await readUploadFile(file);
  if (!data) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return new NextResponse(data, {
    status: 200,
    headers: {
      "content-type": uploadContentType(file),
      "cache-control": "public, max-age=3600",
    },
  });
}
