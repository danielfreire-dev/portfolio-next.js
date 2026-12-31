"use client";

import { useLocale } from "next-intl";
import CustomSelect from "./CustomSelect";

/**
 * LocaleSwitcher - Desktop language selector component.
 *
 * Retrieves the current locale via `useLocale()`, defines the available
 * locales with their display labels (additional locales can be added to the
 * list as needed), and passes them to the `CustomSelect` dropdown.
 */
const LocaleSwitcher = () => {
	const currentLocale = useLocale();

	const locales = [
		{ value: "en", label: "🇬🇧 English" },
		{ value: "pt", label: "🇵🇹 Português" },
		{ value: "da", label: "🇩🇰 Dansk" },
		{ value: "pl", label: "🇵🇱 Polski" },
		{ value: "de", label: "🇩🇪 Deutsch" },
		{ value: "cs", label: "🇨🇿 Čeština" },
	];

	return (
		<CustomSelect
			defaultValue={currentLocale}
			locales={locales}
		/>
	);
};

export default LocaleSwitcher;
