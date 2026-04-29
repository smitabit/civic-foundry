"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getIntakeFormOptions, submitKitRequest } from "@/app/build/actions";
import {
	COMPLEXITY_OPTIONS,
	STAKEHOLDER_OPTIONS,
	type CityProfileRow,
	type Complexity,
	type UseCaseTemplateRow,
	useCaseLabel,
} from "@/lib/intake";

const CUSTOM = "__custom__";
const TOTAL_STEPS = 5;

type BuildIntakeFormProps = {
	/** When set (e.g. from `/build?cityId=…`), pre-select this city once options load. */
	initialCityId?: string | null;
};

function isValidEmail(v: string): boolean {
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
}

export default function BuildIntakeForm({
	initialCityId = null,
}: BuildIntakeFormProps) {
	const router = useRouter();
	const initialCityAppliedRef = useRef<string | null>(null);
	const [step, setStep] = useState(1);
	const [submitting, setSubmitting] = useState(false);
	const [submitError, setSubmitError] = useState<string | null>(null);

	const [cities, setCities] = useState<CityProfileRow[]>([]);
	const [useCases, setUseCases] = useState<UseCaseTemplateRow[]>([]);
	const [optionsError, setOptionsError] = useState<string | null>(null);
	const [optionsLoading, setOptionsLoading] = useState(true);

	const [founderName, setFounderName] = useState("");
	const [email, setEmail] = useState("");
	const [companyName, setCompanyName] = useState("");

	const [cityId, setCityId] = useState("");
	const [customCity, setCustomCity] = useState("");

	const [useCaseId, setUseCaseId] = useState("");
	const [customUseCase, setCustomUseCase] = useState("");
	const [dataNeeds, setDataNeeds] = useState("");
	const [techStack, setTechStack] = useState("");

	const [stakeholders, setStakeholders] = useState<string[]>([]);
	const [complexity, setComplexity] = useState<Complexity | "">("");

	const loadOptions = useCallback(async () => {
		setOptionsLoading(true);
		setOptionsError(null);
		try {
			const { cities: nextCities, useCases: nextUseCases, error } =
				await getIntakeFormOptions();
			setCities(nextCities);
			setUseCases(nextUseCases);
			if (error) {
				setOptionsError(error);
			}
		} catch (e) {
			setOptionsError(
				e instanceof Error ? e.message : "Failed to load options"
			);
		} finally {
			setOptionsLoading(false);
		}
	}, []);

	useEffect(() => {
		void loadOptions();
	}, [loadOptions]);

	useEffect(() => {
		initialCityAppliedRef.current = null;
	}, [initialCityId]);

	useEffect(() => {
		if (!initialCityId || optionsLoading) return;
		if (initialCityAppliedRef.current === initialCityId) return;
		const exists = cities.some((c) => c.id === initialCityId);
		if (exists) {
			setCityId(initialCityId);
			initialCityAppliedRef.current = initialCityId;
		}
	}, [initialCityId, optionsLoading, cities]);

	const cityCustom = cityId === CUSTOM;
	const useCaseCustom = useCaseId === CUSTOM;

	const selectedCityLabel = useMemo(() => {
		if (cityCustom && customCity.trim()) return customCity.trim();
		const c = cities.find((x) => x.id === cityId);
		if (!c) return "—";
		const st = c.state?.trim();
		return st ? `${c.city_name}, ${st}` : c.city_name;
	}, [cities, cityId, cityCustom, customCity]);

	const selectedUseCaseLabel = useMemo(() => {
		if (useCaseCustom && customUseCase.trim()) return customUseCase.trim();
		const u = useCases.find((x) => x.id === useCaseId);
		if (!u) return "—";
		return useCaseLabel(u);
	}, [useCases, useCaseId, useCaseCustom, customUseCase]);

	const validateFields: ValidateFields = {
		founderName,
		email,
		companyName,
		cityId,
		customCity,
		useCaseId,
		customUseCase,
		dataNeeds,
		techStack,
		stakeholders,
		complexity,
	};

	const stepError = validateStep(step, validateFields);
	const fullValidationError = validateAllSteps(validateFields);
	const displayedFormError =
		step === TOTAL_STEPS ? fullValidationError : stepError;

	function toggleStakeholder(label: string) {
		setStakeholders((prev) =>
			prev.includes(label)
				? prev.filter((s) => s !== label)
				: [...prev, label]
		);
	}

	function goNext() {
		if (stepError) return;
		setStep((s) => Math.min(s + 1, TOTAL_STEPS));
	}

	function goBack() {
		setSubmitError(null);
		setStep((s) => Math.max(s - 1, 1));
	}

	async function handleSubmit() {
		if (fullValidationError) {
			setSubmitError(fullValidationError);
			return;
		}
		setSubmitting(true);
		setSubmitError(null);

		const payload = {
			founder_name: founderName.trim(),
			email: email.trim(),
			company_name: companyName.trim(),
			city_id: cityCustom || !cityId ? null : cityId,
			custom_city_name:
				cityCustom && customCity.trim() ? customCity.trim() : null,
			use_case_template_id:
				useCaseCustom || !useCaseId ? null : useCaseId,
			custom_use_case_description:
				useCaseCustom && customUseCase.trim()
					? customUseCase.trim()
					: null,
			data_needs_description: dataNeeds.trim(),
			tech_stack: techStack.trim(),
			stakeholders: [...stakeholders],
			complexity: complexity as Complexity,
		};

		const result = await submitKitRequest(payload);
		setSubmitting(false);
		if (result.ok) {
			router.push(`/kit/${result.id}`);
		} else {
			setSubmitError(result.error);
		}
	}

	const progressPct = (step / TOTAL_STEPS) * 100;

	return (
		<div className="w-full max-w-2xl mx-auto">
			<div className="mb-10">
				<div className="mb-2 flex justify-between text-sm text-slate-600 dark:text-slate-400">
					<span>Step {step} of {TOTAL_STEPS}</span>
					<span>{Math.round(progressPct)}% complete</span>
				</div>
				<div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/90 dark:bg-slate-800/90">
					<div
						className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-cyan-500 transition-[width] duration-300 ease-out"
						style={{ width: `${progressPct}%` }}
					/>
				</div>
			</div>

			<div className="rounded-2xl border border-white/60 bg-white/80 px-6 py-8 shadow-xl shadow-slate-900/5 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/60 sm:px-10 sm:py-10">
				{optionsError && (
					<div
						className="mb-6 rounded-xl border border-amber-200/80 bg-amber-50/90 px-4 py-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-100"
						role="alert"
					>
						<p className="font-medium">Could not load all options</p>
						<p className="mt-1 opacity-90">{optionsError}</p>
						<button
							type="button"
							onClick={() => void loadOptions()}
							className="mt-3 text-sm font-semibold underline underline-offset-2"
						>
							Retry
						</button>
					</div>
				)}

				{step === 1 && (
					<StepAboutYou
						founderName={founderName}
						setFounderName={setFounderName}
						email={email}
						setEmail={setEmail}
						companyName={companyName}
						setCompanyName={setCompanyName}
					/>
				)}
				{step === 2 && (
					<StepCity
						cities={cities}
						loading={optionsLoading}
						cityId={cityId}
						setCityId={setCityId}
						customCity={customCity}
						setCustomCity={setCustomCity}
						cityCustom={cityCustom}
						initialCityId={initialCityId}
					/>
				)}
				{step === 3 && (
					<StepUseCase
						useCases={useCases}
						loading={optionsLoading}
						useCaseId={useCaseId}
						setUseCaseId={setUseCaseId}
						useCaseCustom={useCaseCustom}
						customUseCase={customUseCase}
						setCustomUseCase={setCustomUseCase}
						dataNeeds={dataNeeds}
						setDataNeeds={setDataNeeds}
						techStack={techStack}
						setTechStack={setTechStack}
					/>
				)}
				{step === 4 && (
					<StepStakeholders
						stakeholders={stakeholders}
						toggleStakeholder={toggleStakeholder}
						complexity={complexity}
						setComplexity={setComplexity}
					/>
				)}
				{step === 5 && (
					<StepReview
						founderName={founderName}
						email={email}
						companyName={companyName}
						cityLabel={selectedCityLabel}
						useCaseLabelText={selectedUseCaseLabel}
						dataNeeds={dataNeeds}
						techStack={techStack}
						stakeholders={stakeholders}
						complexity={complexity}
					/>
				)}

				{displayedFormError && (
					<p className="mt-6 text-sm text-red-600 dark:text-red-400" role="alert">
						{displayedFormError}
					</p>
				)}
				{submitError && (
					<p className="mt-2 text-sm text-red-600 dark:text-red-400" role="alert">
						{submitError}
					</p>
				)}

				<div className="mt-10 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
					<button
						type="button"
						onClick={goBack}
						disabled={step === 1 || submitting}
						className="rounded-full border border-slate-300/90 bg-white/80 px-6 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-40 dark:border-slate-600 dark:bg-slate-900/50 dark:text-slate-200 dark:hover:bg-slate-800/80"
					>
						Back
					</button>
					{step < TOTAL_STEPS ? (
						<button
							type="button"
							onClick={goNext}
							disabled={!!stepError}
							className="rounded-full bg-gradient-to-r from-indigo-600 to-cyan-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition-all hover:from-indigo-500 hover:to-cyan-500 disabled:pointer-events-none disabled:opacity-40"
						>
							Next
						</button>
					) : (
						<button
							type="button"
							onClick={() => void handleSubmit()}
							disabled={!!fullValidationError || submitting}
							className="rounded-full bg-gradient-to-r from-indigo-600 to-cyan-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition-all hover:from-indigo-500 hover:to-cyan-500 disabled:pointer-events-none disabled:opacity-40"
						>
							{submitting ? "Submitting…" : "Submit request"}
						</button>
					)}
				</div>
			</div>
		</div>
	);
}

type ValidateFields = {
	founderName: string;
	email: string;
	companyName: string;
	cityId: string;
	customCity: string;
	useCaseId: string;
	customUseCase: string;
	dataNeeds: string;
	techStack: string;
	stakeholders: string[];
	complexity: Complexity | "";
};

function validateAllSteps(f: ValidateFields): string | null {
	for (let s = 1; s <= 4; s++) {
		const err = validateStep(s, f);
		if (err) return err;
	}
	return null;
}

function validateStep(s: number, f: ValidateFields): string | null {
	switch (s) {
		case 1:
			if (!f.founderName.trim()) return "Please enter your name.";
			if (!f.email.trim() || !isValidEmail(f.email))
				return "Please enter a valid email.";
			if (!f.companyName.trim()) return "Please enter your company name.";
			return null;
		case 2:
			if (!f.cityId) return "Select a city or choose “My city isn’t listed”.";
			if (f.cityId === CUSTOM && !f.customCity.trim())
				return "Please enter your city name.";
			return null;
		case 3:
			if (!f.useCaseId)
				return "Select a use case or choose “My use case isn’t listed”.";
			if (f.useCaseId === CUSTOM && !f.customUseCase.trim())
				return "Please describe your use case.";
			if (!f.dataNeeds.trim())
				return "Please describe the data you need for your demo.";
			if (!f.techStack.trim()) return "Please enter your product’s tech stack.";
			return null;
		case 4:
			if (f.stakeholders.length === 0)
				return "Select at least one stakeholder group.";
			if (!f.complexity) return "Select a demo complexity level.";
			return null;
		case 5:
			return null;
		default:
			return null;
	}
}

function StepAboutYou({
	founderName,
	setFounderName,
	email,
	setEmail,
	companyName,
	setCompanyName,
}: {
	founderName: string;
	setFounderName: (v: string) => void;
	email: string;
	setEmail: (v: string) => void;
	companyName: string;
	setCompanyName: (v: string) => void;
}) {
	return (
		<div>
			<h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
				About you
			</h2>
			<p className="mt-2 text-zinc-600 dark:text-zinc-400">
				Tell us who you are so we can follow up on your demo kit.
			</p>
			<div className="mt-8 space-y-5">
				<label className="block">
					<span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
						Founder name
					</span>
					<input
						type="text"
						value={founderName}
						onChange={(e) => setFounderName(e.target.value)}
						autoComplete="name"
						className="mt-1.5 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2.5 text-zinc-900 dark:text-white outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-500"
					/>
				</label>
				<label className="block">
					<span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
						Email
					</span>
					<input
						type="email"
						value={email}
						onChange={(e) => setEmail(e.target.value)}
						autoComplete="email"
						className="mt-1.5 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2.5 text-zinc-900 dark:text-white outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-500"
					/>
				</label>
				<label className="block">
					<span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
						Company name
					</span>
					<input
						type="text"
						value={companyName}
						onChange={(e) => setCompanyName(e.target.value)}
						autoComplete="organization"
						className="mt-1.5 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2.5 text-zinc-900 dark:text-white outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-500"
					/>
				</label>
			</div>
		</div>
	);
}

function StepCity({
	cities,
	loading,
	cityId,
	setCityId,
	customCity,
	setCustomCity,
	cityCustom,
	initialCityId,
}: {
	cities: CityProfileRow[];
	loading: boolean;
	cityId: string;
	setCityId: (v: string) => void;
	customCity: string;
	setCustomCity: (v: string) => void;
	cityCustom: boolean;
	initialCityId?: string | null;
}) {
	return (
		<div>
			<h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
				Target city
			</h2>
			<p className="mt-2 text-zinc-600 dark:text-zinc-400">
				Choose the city your demo should focus on.
			</p>
			<div className="mt-8 space-y-5">
				<label className="block">
					<span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
						City
					</span>
					<select
						value={cityId}
						onChange={(e) => setCityId(e.target.value)}
						disabled={loading}
						className="mt-1.5 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2.5 text-zinc-900 dark:text-white outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-500 disabled:opacity-50"
					>
						<option value="">
							{loading ? "Loading cities…" : "Select a city"}
						</option>
						{cities.map((c) => (
							<option key={c.id} value={c.id}>
								{c.state?.trim()
									? `${c.city_name}, ${c.state}`
									: c.city_name}
							</option>
						))}
						<option value={CUSTOM}>My city isn&apos;t listed</option>
					</select>
				</label>
				{initialCityId && (
					<div className="rounded-xl border border-indigo-200/80 bg-indigo-50/80 px-4 py-3 text-sm dark:border-indigo-500/30 dark:bg-indigo-950/40">
						<Link
							href={`/intelligence/${initialCityId}`}
							className="font-semibold text-indigo-700 underline-offset-2 hover:underline dark:text-cyan-300"
						>
							View intelligence for this city →
						</Link>
					</div>
				)}
				{cityCustom && (
					<label className="block">
						<span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
							Your city name
						</span>
						<input
							type="text"
							value={customCity}
							onChange={(e) => setCustomCity(e.target.value)}
							placeholder="e.g. Austin, TX"
							className="mt-1.5 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2.5 text-zinc-900 dark:text-white outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-500"
						/>
					</label>
				)}
			</div>
		</div>
	);
}

function StepUseCase({
	useCases,
	loading,
	useCaseId,
	setUseCaseId,
	useCaseCustom,
	customUseCase,
	setCustomUseCase,
	dataNeeds,
	setDataNeeds,
	techStack,
	setTechStack,
}: {
	useCases: UseCaseTemplateRow[];
	loading: boolean;
	useCaseId: string;
	setUseCaseId: (v: string) => void;
	useCaseCustom: boolean;
	customUseCase: string;
	setCustomUseCase: (v: string) => void;
	dataNeeds: string;
	setDataNeeds: (v: string) => void;
	techStack: string;
	setTechStack: (v: string) => void;
}) {
	return (
		<div>
			<h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
				Use case
			</h2>
			<p className="mt-2 text-zinc-600 dark:text-zinc-400">
				Match a template or describe your own. Then tell us what data and stack
				you need.
			</p>
			<div className="mt-8 space-y-5">
				<label className="block">
					<span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
						Use case
					</span>
					<select
						value={useCaseId}
						onChange={(e) => setUseCaseId(e.target.value)}
						disabled={loading}
						className="mt-1.5 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2.5 text-zinc-900 dark:text-white outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-500 disabled:opacity-50"
					>
						<option value="">
							{loading ? "Loading use cases…" : "Select a use case"}
						</option>
						{useCases.map((u) => (
							<option key={u.id} value={u.id}>
								{useCaseLabel(u)}
							</option>
						))}
						<option value={CUSTOM}>My use case isn&apos;t listed</option>
					</select>
				</label>
				{useCaseCustom && (
					<label className="block">
						<span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
							Describe your use case
						</span>
						<textarea
							value={customUseCase}
							onChange={(e) => setCustomUseCase(e.target.value)}
							rows={4}
							className="mt-1.5 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2.5 text-zinc-900 dark:text-white outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-500 resize-y min-h-[100px]"
						/>
					</label>
				)}
				<label className="block">
					<span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
						Describe the specific data you need for your demo
					</span>
					<textarea
						value={dataNeeds}
						onChange={(e) => setDataNeeds(e.target.value)}
						rows={4}
						className="mt-1.5 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2.5 text-zinc-900 dark:text-white outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-500 resize-y min-h-[100px]"
					/>
				</label>
				<label className="block">
					<span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
						What is your product&apos;s tech stack?
					</span>
					<span className="mt-1 block text-xs text-zinc-500 dark:text-zinc-500">
						e.g. React, Python, REST APIs
					</span>
					<input
						type="text"
						value={techStack}
						onChange={(e) => setTechStack(e.target.value)}
						className="mt-1.5 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2.5 text-zinc-900 dark:text-white outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-500"
					/>
				</label>
			</div>
		</div>
	);
}

function StepStakeholders({
	stakeholders,
	toggleStakeholder,
	complexity,
	setComplexity,
}: {
	stakeholders: string[];
	toggleStakeholder: (label: string) => void;
	complexity: Complexity | "";
	setComplexity: (v: Complexity) => void;
}) {
	return (
		<div>
			<h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
				Stakeholders & complexity
			</h2>
			<p className="mt-2 text-zinc-600 dark:text-zinc-400">
				Who needs to see this demo, and how deep should we go?
			</p>

			<fieldset className="mt-8">
				<legend className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
					Top stakeholders
				</legend>
				<div className="mt-3 grid gap-3 sm:grid-cols-2">
					{STAKEHOLDER_OPTIONS.map((label) => (
						<label
							key={label}
							className="flex items-center gap-3 rounded-lg border border-zinc-200 dark:border-zinc-800 px-3 py-2.5 cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-900/80 has-[:checked]:border-zinc-400 dark:has-[:checked]:border-zinc-600"
						>
							<input
								type="checkbox"
								checked={stakeholders.includes(label)}
								onChange={() => toggleStakeholder(label)}
								className="size-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-500"
							/>
							<span className="text-sm text-zinc-800 dark:text-zinc-200">
								{label}
							</span>
						</label>
					))}
				</div>
			</fieldset>

			<fieldset className="mt-10">
				<legend className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
					Demo complexity
				</legend>
				<div className="mt-3 space-y-3">
					{COMPLEXITY_OPTIONS.map((opt) => (
						<label
							key={opt.value}
							className="flex gap-3 rounded-lg border border-zinc-200 dark:border-zinc-800 px-4 py-3 cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-900/80 has-[:checked]:border-zinc-900 dark:has-[:checked]:border-zinc-100"
						>
							<input
								type="radio"
								name="complexity"
								value={opt.value}
								checked={complexity === opt.value}
								onChange={() => setComplexity(opt.value)}
								className="mt-1 size-4 border-zinc-300 text-zinc-900 focus:ring-zinc-500"
							/>
							<span>
								<span className="block text-sm font-semibold text-zinc-900 dark:text-white">
									{opt.label}
								</span>
								<span className="block text-sm text-zinc-600 dark:text-zinc-400 mt-0.5">
									{opt.description}
								</span>
							</span>
						</label>
					))}
				</div>
			</fieldset>
		</div>
	);
}

function StepReview({
	founderName,
	email,
	companyName,
	cityLabel,
	useCaseLabelText,
	dataNeeds,
	techStack,
	stakeholders,
	complexity,
}: {
	founderName: string;
	email: string;
	companyName: string;
	cityLabel: string;
	useCaseLabelText: string;
	dataNeeds: string;
	techStack: string;
	stakeholders: string[];
	complexity: Complexity | "";
}) {
	const complexityLabel = COMPLEXITY_OPTIONS.find((c) => c.value === complexity);
	return (
		<div>
			<h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
				Review & submit
			</h2>
			<p className="mt-2 text-zinc-600 dark:text-zinc-400">
				Confirm your details before we create your kit request.
			</p>
			<dl className="mt-8 divide-y divide-zinc-200 dark:divide-zinc-800 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
				<ReviewRow label="Founder" value={founderName} />
				<ReviewRow label="Email" value={email} />
				<ReviewRow label="Company" value={companyName} />
				<ReviewRow label="City" value={cityLabel} />
				<ReviewRow label="Use case" value={useCaseLabelText} />
				<ReviewRow label="Data needs" value={dataNeeds} multiline />
				<ReviewRow label="Tech stack" value={techStack} />
				<ReviewRow
					label="Stakeholders"
					value={stakeholders.length ? stakeholders.join(", ") : "—"}
				/>
				<ReviewRow
					label="Complexity"
					value={
						complexityLabel
							? `${complexityLabel.label} — ${complexityLabel.description}`
							: "—"
					}
				/>
			</dl>
		</div>
	);
}

function ReviewRow({
	label,
	value,
	multiline,
}: {
	label: string;
	value: string;
	multiline?: boolean;
}) {
	return (
		<div className="grid gap-1 sm:grid-cols-[140px_1fr] px-4 py-3 bg-zinc-50/80 dark:bg-zinc-900/40">
			<dt className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-500">
				{label}
			</dt>
			<dd
				className={`text-sm text-zinc-900 dark:text-zinc-100 ${multiline ? "whitespace-pre-wrap" : ""}`}
			>
				{value || "—"}
			</dd>
		</div>
	);
}
