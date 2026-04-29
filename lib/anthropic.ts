/** Same model as generate-kit and intelligence routes. */
export const CLAUDE_MODEL = "claude-sonnet-4-20250514";
export const MODEL = CLAUDE_MODEL;

type JsonRecord = Record<string, unknown>;

/**
 * Anthropic Messages API — server-only (uses ANTHROPIC_API_KEY).
 */
export async function callClaude(
	system: string,
	user: string,
	maxTokens = 16384
): Promise<string> {
	const key = process.env.ANTHROPIC_API_KEY?.trim();
	if (!key) {
		throw new Error("ANTHROPIC_API_KEY is not set");
	}
	const res = await fetch("https://api.anthropic.com/v1/messages", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"x-api-key": key,
			"anthropic-version": "2023-06-01",
		},
		body: JSON.stringify({
			model: CLAUDE_MODEL,
			max_tokens: maxTokens,
			system,
			messages: [{ role: "user", content: user }],
		}),
	});
	const raw = await res.text();
	if (!res.ok) {
		throw new Error(`Anthropic ${res.status}: ${raw.slice(0, 500)}`);
	}
	let data: JsonRecord;
	try {
		data = JSON.parse(raw) as JsonRecord;
	} catch {
		throw new Error("Invalid JSON from Anthropic");
	}
	const content = data.content as
		| Array<{ type?: string; text?: string }>
		| undefined;
	const block = content?.find((c) => c.type === "text");
	const text = block?.text?.trim();
	if (!text) {
		throw new Error("Empty response from Claude");
	}
	return text;
}
