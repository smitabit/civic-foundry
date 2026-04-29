/** Strip ```json ... ``` wrappers Claude sometimes adds. */
export function stripCodeFences(text: string): string {
	let t = text.trim();
	const fence = /^```(?:json)?\s*\n?([\s\S]*?)\n?```$/im;
	const m = t.match(fence);
	if (m?.[1]) {
		t = m[1].trim();
	}
	return t;
}

export function parseJsonArray(text: string): unknown[] {
	const cleaned = stripCodeFences(text).trim();
	const parsed = JSON.parse(cleaned) as unknown;
	if (!Array.isArray(parsed)) {
		throw new Error("Expected a JSON array from model output");
	}
	return parsed;
}

export function parseJsonObject(text: string): Record<string, unknown> {
	const cleaned = stripCodeFences(text).trim();
	const parsed = JSON.parse(cleaned) as unknown;
	if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
		throw new Error("Expected a JSON object from model output");
	}
	return parsed as Record<string, unknown>;
}
