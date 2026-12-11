"use client";

import { usePathname } from "@/i18n/navigation";
import { TransitionOverlay } from "./TransitionOverlay";
import { ReactNode } from "react";

/** Props for {@link TransitionProvider}. */
interface TransitionProviderProps {
	children: ReactNode;
}

/**
 * TransitionProvider — Client component wrapper that ensures TransitionOverlay
 * re-renders on pathname changes during client-side navigation.
 *
 * In Next.js App Router, server component layouts don't re-render during
 * client-side navigation. Calling `usePathname()` forces this client wrapper
 * to re-render when the pathname changes so TransitionOverlay properly detects
 * pathname changes and triggers the uncovering animation.
 */
export function TransitionProvider({ children }: TransitionProviderProps) {
	usePathname();

	return (
		<>
			<TransitionOverlay />
			{children}
		</>
	);
}
