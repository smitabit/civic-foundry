import { NextResponse } from "next/server";
import { generateKitArtifacts } from "@/lib/generate-kit";

export const runtime = "nodejs";
export const maxDuration = 300;

type Body = {
	kit_request_id?: string;
};

export async function POST(request: Request) {
	let body: Body;
	try {
		body = (await request.json()) as Body;
	} catch {
		return NextResponse.json(
			{ ok: false, error: "Invalid JSON body" },
			{ status: 400 }
		);
	}

	const kit_request_id = body.kit_request_id?.trim();
	if (!kit_request_id) {
		return NextResponse.json(
			{ ok: false, error: "Missing kit_request_id" },
			{ status: 400 }
		);
	}

	try {
		const result = await generateKitArtifacts(kit_request_id);
		if (!result.ok) {
			return NextResponse.json(
				{ ok: false, error: result.error },
				{ status: result.status }
			);
		}
		return NextResponse.json({
			ok: true,
			artifact_ids: result.artifact_ids,
		});
	} catch (e) {
		const message =
			e instanceof Error ? e.message : "Unexpected server error";
		return NextResponse.json({ ok: false, error: message }, { status: 500 });
	}
}
