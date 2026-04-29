"use client";

import { useRouter } from "next/navigation";
import PrimaryButton from "@/components/PrimaryButton";

export default function DemoKitCTA() {
	const router = useRouter();
	return (
		<div className="mt-12">
			<PrimaryButton
				label="Build Your Demo Kit"
				onClick={() => router.push("/build")}
			/>
		</div>
	);
}
