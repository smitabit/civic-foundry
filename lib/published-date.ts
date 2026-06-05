const MONTHS: Record<string, number> = {
	january: 1,
	february: 2,
	march: 3,
	april: 4,
	may: 5,
	june: 6,
	july: 7,
	august: 8,
	september: 9,
	october: 10,
	november: 11,
	december: 12,
};

/** Stored date has only year precision (models often use YYYY-01-01 as placeholder). */
export function isYearOnlyPublishedDate(isoDate: string): boolean {
	const s = isoDate.trim().slice(0, 10);
	return /^\d{4}$/.test(s) || /^\d{4}-01-01$/.test(s);
}

function pad2(n: number): string {
	return String(n).padStart(2, "0");
}

/** Parse YYYY-MM-DD or common prose dates (e.g. March 04, 2026). */
export function parsePublishedDateString(v: unknown): string | null {
	if (v == null || v === "") return null;
	const s = String(v).trim();
	const iso = s.slice(0, 10);
	if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;

	const prose = s.match(
		/^(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(\d{4})$/i
	);
	if (prose) {
		const month = MONTHS[prose[1].toLowerCase()];
		const day = Number(prose[2]);
		const year = Number(prose[3]);
		if (month && day >= 1 && day <= 31 && year >= 2000) {
			return `${year}-${pad2(month)}-${pad2(day)}`;
		}
	}

	const d = new Date(s);
	if (!Number.isNaN(d.getTime())) {
		return d.toISOString().slice(0, 10);
	}
	return null;
}

/** Find the first plausible publication date mentioned in text. */
export function extractPublishedDateFromText(text: string): string | null {
	const patterns = [
		/\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(\d{4})\b/gi,
		/\b(\d{4})-(\d{2})-(\d{2})\b/g,
		/\bon\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(\d{4})\b/gi,
	];

	for (const pattern of patterns) {
		const re = new RegExp(pattern.source, pattern.flags);
		let m: RegExpExecArray | null;
		while ((m = re.exec(text)) !== null) {
			if (m[0].includes("-") && m.length >= 4) {
				const iso = `${m[1]}-${m[2]}-${m[3]}`;
				if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
			} else if (m.length >= 4) {
				const parsed = parsePublishedDateString(
					`${m[1]} ${m[2]}, ${m[3]}`
				);
				if (parsed) return parsed;
			}
		}
	}
	return null;
}

/** Prefer a precise date from summary when storage used a year-only placeholder. */
export function resolvePublishedDate(
	stored: string,
	summary?: string | null
): string {
	const base = parsePublishedDateString(stored) ?? stored.trim().slice(0, 10);
	if (!isYearOnlyPublishedDate(base)) return base;
	if (summary) {
		const fromText = extractPublishedDateFromText(summary);
		if (fromText && !isYearOnlyPublishedDate(fromText)) return fromText;
	}
	return base;
}
