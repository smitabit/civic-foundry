"use server";

import { fetchKitBundle } from "@/lib/kit-bundle";

export async function refreshKitBundleAction(kitRequestId: string) {
	return fetchKitBundle(kitRequestId);
}
