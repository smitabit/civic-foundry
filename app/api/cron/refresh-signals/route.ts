import { NextResponse } from "next/server";
import { refreshAllCitySignals } from "@/lib/signal-refresh";

export const runtime = "nodejs";
export const maxDuration = 300;

function isAuthorized(request: Request): boolean {
	const secret = process.env.CRON_SECRET?.trim();
	if (!secret) {
		// Allow in dev when CRON_SECRET is unset; require secret in production.
		return process.env.NODE_ENV !== "production";
	}
	const auth = request.headers.get("authorization");
	return auth === `Bearer ${secret}`;
}

/** Weekly cron: refresh buying signals for all cities via Perplexity + Claude. */
export async function GET(request: Request) {
	if (!isAuthorized(request)) {
		return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
	}

	try {
		const result = await refreshAllCitySignals();
		return NextResponse.json({ ok: true, ...result });
	} catch (e) {
		const msg = e instanceof Error ? e.message : "Refresh failed";
		return NextResponse.json({ ok: false, error: msg }, { status: 500 });
	}
}
