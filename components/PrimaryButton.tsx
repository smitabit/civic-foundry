import React from "react";

type PrimaryButtonProps = {
	label: string;
	onClick?: () => void;
	type?: "button" | "submit" | "reset";
	className?: string;
};

export default function PrimaryButton({
	label,
	onClick,
	type = "button",
	className = "",
}: PrimaryButtonProps) {
	return (
		<button
			type={type}
			onClick={onClick}
			className={`inline-flex items-center justify-center rounded-full px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-indigo-500/25 transition-all bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 hover:shadow-indigo-500/35 active:scale-[0.98] dark:shadow-cyan-900/40 ${className}`}
		>
			{label}
		</button>
	);
}

