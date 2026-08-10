import { handleWeddingApi } from "../../../lib/server/wedding-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) { return handleWeddingApi(request); }
export async function POST(request: Request) { return handleWeddingApi(request); }
export async function PATCH(request: Request) { return handleWeddingApi(request); }
export async function DELETE(request: Request) { return handleWeddingApi(request); }
