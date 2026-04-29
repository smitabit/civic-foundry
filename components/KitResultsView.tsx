"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { refreshKitBundleAction } from "@/app/kit/[id]/actions";
import SiteBackground from "@/components/SiteBackground";
import SiteHeader from "@/components/SiteHeader";
import type { KitArtifactSummary, KitBundle } from "@/lib/kit-bundle";
import {
	ARTIFACT_TYPE_API_SCHEMA,
	ARTIFACT_TYPE_ARCHITECTURE,
	ARTIFACT_TYPE_DATASET,
} from "@/lib/generate-kit";

type Props = {
	initial: KitBundle;
};

/** True only while the server is actively generating (not the same as "pending"). */
function isGeneratingStatus(s: string): boolean {
	return s.toLowerCase() === "generating";
}

function badgeStyles(artifactType: string): string {
	if (artifactType === ARTIFACT_TYPE_DATASET) {
		return "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-200 ring-1 ring-blue-200/60 dark:ring-blue-800/60";
	}
	if (artifactType === ARTIFACT_TYPE_API_SCHEMA) {
		return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-200 ring-1 ring-emerald-200/60 dark:ring-emerald-800/60";
	}
	if (artifactType === ARTIFACT_TYPE_ARCHITECTURE) {
		return "bg-orange-100 text-orange-900 dark:bg-orange-950/80 dark:text-orange-200 ring-1 ring-orange-200/60 dark:ring-orange-800/60";
	}
	return "bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200 ring-1 ring-zinc-300/60 dark:ring-zinc-600/60";
}

function previewText(content: string, lines = 10): string {
	return content.split("\n").slice(0, lines).join("\n");
}

function downloadExtension(format: string): string {
	const f = format.toLowerCase();
	if (f === "json") return "json";
	if (f === "yaml" || f === "yml") return "yaml";
	if (f === "markdown" || f === "md") return "md";
	return "txt";
}

function slugForFile(artifactType: string): string {
	return artifactType
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "")
		.slice(0, 40) || "artifact";
}

export default function KitResultsView({ initial }: Props) {
	const [bundle, setBundle] = useState<KitBundle>(initial);
	const [modalArtifact, setModalArtifact] = useState<KitArtifactSummary | null>(
		null
	);
	const [copyToast, setCopyToast] = useState<string | null>(null);
	const [genError, setGenError] = useState<string | null>(null);
	const [localGenerating, setLocalGenerating] = useState(false);

	const showBlockingLoader =
		isGeneratingStatus(bundle.status) || localGenerating;

	const refresh = useCallback(async () => {
		const next = await refreshKitBundleAction(bundle.kitRequestId);
		if (next) setBundle(next);
	}, [bundle.kitRequestId]);

	// Poll while Supabase reports generating (e.g. another tab or long server job).
	useEffect(() => {
		if (!isGeneratingStatus(bundle.status) || localGenerating) return;
		const id = window.setInterval(() => {
			void refresh();
		}, 5000);
		return () => window.clearInterval(id);
	}, [bundle.status, localGenerating, refresh]);

	useEffect(() => {
		if (!modalArtifact) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") setModalArtifact(null);
		};
		document.addEventListener("keydown", onKey);
		document.body.style.overflow = "hidden";
		return () => {
			document.removeEventListener("keydown", onKey);
			document.body.style.overflow = "";
		};
	}, [modalArtifact]);

	const showToast = useCallback((msg: string) => {
		setCopyToast(msg);
		window.setTimeout(() => setCopyToast(null), 2500);
	}, []);

	const copyContent = useCallback(
		async (text: string, label: string) => {
			try {
				await navigator.clipboard.writeText(text);
				showToast(`${label} copied`);
			} catch {
				showToast("Could not copy");
			}
		},
		[showToast]
	);

	const shareUrl = useCallback(async () => {
		const url = typeof window !== "undefined" ? window.location.href : "";
		try {
			await navigator.clipboard.writeText(url);
			showToast("Link copied");
		} catch {
			showToast("Could not copy link");
		}
	}, [showToast]);

	const downloadArtifact = useCallback((a: KitArtifactSummary) => {
		const ext = downloadExtension(a.content_format);
		const name = `demo-kit-${slugForFile(a.artifact_type)}-${bundle.kitRequestId.slice(0, 8)}.${ext}`;
		const blob = new Blob([a.content], {
			type: ext === "json" ? "application/json" : "text/plain;charset=utf-8",
		});
		const u = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = u;
		link.download = name;
		link.click();
		URL.revokeObjectURL(u);
		showToast("Download started");
	}, [bundle.kitRequestId, showToast]);

	const handleGenerate = useCallback(async () => {
		setGenError(null);
		setLocalGenerating(true);
		try {
			const res = await fetch("/api/generate-kit", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					kit_request_id: bundle.kitRequestId,
				}),
			});
			const data = (await res.json()) as {
				ok?: boolean;
				error?: string;
			};
			if (!res.ok || !data.ok) {
				throw new Error(data.error ?? `Request failed (${res.status})`);
			}
			const next = await refreshKitBundleAction(bundle.kitRequestId);
			if (next) setBundle(next);
			showToast("Kit generated");
		} catch (e) {
			setGenError(e instanceof Error ? e.message : "Generation failed");
			const next = await refreshKitBundleAction(bundle.kitRequestId);
			if (next) setBundle(next);
		} finally {
			setLocalGenerating(false);
		}
	}, [bundle.kitRequestId, showToast]);

	const headerTitle = useMemo(
		() =>
			`Demo Kit: ${bundle.cityDisplayName} — ${bundle.useCaseDisplayName}`,
		[bundle.cityDisplayName, bundle.useCaseDisplayName]
	);

	if (showBlockingLoader) {
		return (
			<SiteBackground>
				<div className="flex min-h-screen flex-col">
					<SiteHeader />
					<main className="flex flex-1 flex-col items-center justify-center px-6 py-20">
						<div
							className="size-12 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600 dark:border-cyan-900/50 dark:border-t-cyan-400"
							aria-hidden
						/>
						<p className="mt-8 max-w-md text-center text-lg font-medium text-slate-900 dark:text-white">
							Your Demo Kit is being generated...
						</p>
						<p className="mt-2 max-w-sm text-center text-sm text-slate-600 dark:text-slate-400">
							This page refreshes every few seconds. Large kits can take several
							minutes.
						</p>
					</main>
				</div>
			</SiteBackground>
		);
	}

	return (
		<SiteBackground>
			<div className="text-slate-900 dark:text-slate-100">
				{copyToast && (
					<div
						className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full border border-white/20 bg-slate-900/95 px-4 py-2 text-sm font-medium text-white shadow-xl backdrop-blur-sm dark:bg-slate-100/95 dark:text-slate-900"
						role="status"
					>
						{copyToast}
					</div>
				)}

				<SiteHeader />

				<main className="mx-auto max-w-3xl px-6 py-10 sm:py-14">
				<h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
					{headerTitle}
				</h1>
				<p className="mt-3 text-slate-600 dark:text-slate-400">
					{bundle.artifacts.length > 0
						? "Your readiness package is ready. Review each artifact below."
						: "Run generation to produce your dataset, API schema, and architecture notes."}
				</p>

				{bundle.artifacts.length === 0 ? (
					<div className="mt-12 rounded-2xl border border-white/50 bg-white/80 p-8 text-center shadow-lg shadow-slate-900/5 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/60">
						<p className="text-slate-600 dark:text-slate-400">
							No artifacts yet. Click <strong>Generate kit</strong> below to
							create datasets, API specs, and architecture notes (this can take a
							few minutes).
						</p>
					</div>
				) : (
					<ul className="mt-10 space-y-8">
						{bundle.artifacts.map((a) => (
							<li
								key={a.id}
								className="overflow-hidden rounded-2xl border border-white/50 bg-white/85 shadow-lg shadow-slate-900/5 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/55"
							>
								<div className="px-5 pt-5 pb-3 flex flex-wrap items-start justify-between gap-3">
									<div className="flex flex-wrap items-center gap-2">
										<span
											className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeStyles(a.artifact_type)}`}
										>
											{a.artifact_type}
										</span>
										<h2 className="text-lg font-bold text-slate-900 dark:text-white">
											{a.artifact_type}
										</h2>
									</div>
								</div>
								<div className="px-5 pb-5">
									<pre className="max-h-[14rem] overflow-y-auto overflow-x-auto whitespace-pre-wrap break-words rounded-xl border border-slate-200/80 bg-slate-50/90 p-4 font-mono text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-200">
										{previewText(a.content)}
									</pre>
									<div className="mt-4 flex flex-wrap gap-2">
										<button
											type="button"
											onClick={() => setModalArtifact(a)}
											className="rounded-full bg-gradient-to-r from-indigo-600 to-cyan-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition-all hover:from-indigo-500 hover:to-cyan-500"
										>
											View Full
										</button>
										<button
											type="button"
											onClick={() =>
												void copyContent(a.content, "Artifact")
											}
											className="rounded-full border border-slate-300/90 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900/40 dark:text-slate-200 dark:hover:bg-slate-800/80"
										>
											Copy
										</button>
										<button
											type="button"
											onClick={() => downloadArtifact(a)}
											className="rounded-full border border-slate-300/90 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900/40 dark:text-slate-200 dark:hover:bg-slate-800/80"
										>
											Download
										</button>
									</div>
								</div>
							</li>
						))}
					</ul>
				)}

				{genError && (
					<p
						className="mt-8 text-sm text-red-600 dark:text-red-400"
						role="alert"
					>
						{genError}
					</p>
				)}

				<div className="mt-12 flex flex-col gap-3 sm:flex-row sm:gap-4">
					<button
						type="button"
						onClick={() => void handleGenerate()}
						disabled={localGenerating}
						className="inline-flex justify-center rounded-full bg-gradient-to-r from-indigo-600 to-cyan-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition-all hover:from-indigo-500 hover:to-cyan-500 disabled:opacity-50"
					>
						{localGenerating ? "Generating…" : "Generate kit"}
					</button>
					<button
						type="button"
						onClick={() => void shareUrl()}
						className="inline-flex justify-center rounded-full border border-slate-300/90 bg-white/80 px-6 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900/50 dark:text-slate-200 dark:hover:bg-slate-800/80"
					>
						Share kit
					</button>
				</div>
			</main>

			{modalArtifact && (
				<div
					className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm sm:p-8"
					role="dialog"
					aria-modal="true"
					aria-labelledby="kit-modal-title"
					onClick={(e) => {
						if (e.target === e.currentTarget) setModalArtifact(null);
					}}
				>
					<div className="flex max-h-[min(90vh,48rem)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/50 bg-white/95 shadow-2xl shadow-slate-900/20 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/95">
						<div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200/80 px-5 py-4 dark:border-slate-700/80">
							<div>
								<p
									id="kit-modal-title"
									className="text-lg font-bold text-slate-900 dark:text-white"
								>
									{modalArtifact.artifact_type}
								</p>
								<p className="mt-1 text-xs text-slate-500">
									{modalArtifact.content_format.toUpperCase()}
								</p>
							</div>
							<button
								type="button"
								onClick={() => setModalArtifact(null)}
								className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
								aria-label="Close"
							>
								✕
							</button>
						</div>
						<div className="flex-1 overflow-auto p-5">
							<pre className="break-words font-mono text-xs whitespace-pre-wrap text-slate-800 sm:text-sm dark:text-slate-200">
								{modalArtifact.content}
							</pre>
						</div>
						<div className="flex shrink-0 flex-wrap gap-2 border-t border-slate-200/80 px-5 py-4 dark:border-slate-700/80">
							<button
								type="button"
								onClick={() =>
									void copyContent(modalArtifact.content, "Full artifact")
								}
								className="rounded-full border border-slate-300/90 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-800 dark:border-slate-600 dark:bg-slate-900/50 dark:text-slate-200"
							>
								Copy all
							</button>
							<button
								type="button"
								onClick={() => downloadArtifact(modalArtifact)}
								className="rounded-full bg-gradient-to-r from-indigo-600 to-cyan-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-500/20"
							>
								Download
							</button>
						</div>
					</div>
				</div>
			)}
			</div>
		</SiteBackground>
	);
}
