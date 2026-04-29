import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

type Props = {
	children?: ReactNode;
};

export default function SiteHeader({ children }: Props) {
	return (
		<header className="sticky top-0 z-40 border-b border-white/40 bg-white/75 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/75">
			<div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
				<div className="flex flex-wrap items-center gap-4 sm:gap-8">
					<Link
						href="/"
						className="group inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition-colors hover:text-indigo-700 dark:text-slate-400 dark:hover:text-cyan-300"
					>
						<Image
							src="/civic-foundry-shield.png"
							alt="Civic Foundry"
							width={32}
							height={32}
							className="size-8 rounded-lg object-contain shadow-md shadow-indigo-500/20"
							priority
						/>
						<span className="hidden text-base font-bold sm:inline">Civic Foundry</span>
					</Link>
					<nav className="flex items-center gap-4 text-sm font-semibold">
						<Link
							href="/intelligence"
							className="text-slate-600 transition-colors hover:text-indigo-700 dark:text-slate-400 dark:hover:text-cyan-300"
						>
							Intelligence
						</Link>
						<Link
							href="/build"
							className="text-slate-600 transition-colors hover:text-indigo-700 dark:text-slate-400 dark:hover:text-cyan-300"
						>
							Build Kit
						</Link>
					</nav>
				</div>
				{children}
			</div>
		</header>
	);
}
