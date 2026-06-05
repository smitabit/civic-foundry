import { NextResponse } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase";
import { isUuid } from "@/lib/uuid";

export const runtime = "nodejs";

function isValidEmail(e: string): boolean {
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());
}

type PostBody = {
	email?: string;
	source?: string;
	city_id?: string;
};

export async function POST(request: Request) {
	let body: PostBody;
	try {
		body = (await request.json()) as PostBody;
	} catch {
		return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
	}

	const email = body.email?.trim().toLowerCase();
	const source = body.source?.trim().slice(0, 200) || null;
	const city_id = body.city_id?.trim();

	if (!email || !isValidEmail(email)) {
		return NextResponse.json(
			{ ok: false, error: "Valid email required" },
			{ status: 400 }
		);
	}
	if (city_id && !isUuid(city_id)) {
		return NextResponse.json(
			{ ok: false, error: "Invalid city_id" },
			{ status: 400 }
		);
	}

	try {
		const supabase = createSupabaseAdmin();
		const row: Record<string, unknown> = { email, source };
		if (city_id) row.city_id = city_id;

		const { data, error } = await supabase
			.from("waitlist_signups")
			.insert(row)
			.select("id")
			.single();

		if (error) {
			return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
		}

		return NextResponse.json({ ok: true, id: data?.id });
	} catch (e) {
		const msg = e instanceof Error ? e.message : "Save failed";
		return NextResponse.json({ ok: false, error: msg }, { status: 500 });
	}
}
