import { populateCity } from "./populate-city.js";

const CITIES_TO_POPULATE = [
	{ city: "Long Beach", state: "CA" },
	{ city: "San José", state: "CA" },
	{ city: "Oakland", state: "CA" },
	{ city: "Los Angeles", state: "CA" },
	{ city: "San Francisco", state: "CA" },
	{ city: "Sacramento", state: "CA" },
	{ city: "San Diego", state: "CA" },
	{ city: "Fresno", state: "CA" },
];

function sleep(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runBatch(): Promise<void> {
	const startedAt = new Date().toISOString();
	console.log(`[${startedAt}] Starting batch population for ${CITIES_TO_POPULATE.length} cities`);

	let success = 0;
	let failed = 0;

	for (let i = 0; i < CITIES_TO_POPULATE.length; i++) {
		const { city, state } = CITIES_TO_POPULATE[i];
		console.log(`\n=== ${i + 1}/${CITIES_TO_POPULATE.length}: ${city}, ${state} ===`);
		try {
			await populateCity(city, state);
			success += 1;
		} catch (error) {
			failed += 1;
			const msg = error instanceof Error ? error.message : String(error);
			console.error(`Failed ${city}, ${state}: ${msg}`);
		}

		if (i < CITIES_TO_POPULATE.length - 1) {
			console.log("Waiting 3 seconds before next city...");
			await sleep(3000);
		}
	}

	console.log("\nBatch complete.");
	console.log(`Succeeded: ${success}`);
	console.log(`Failed: ${failed}`);
}

runBatch().catch((error) => {
	const msg = error instanceof Error ? error.stack ?? error.message : String(error);
	console.error("Batch runner crashed:", msg);
	process.exitCode = 1;
});
