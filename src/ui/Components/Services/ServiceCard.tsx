import Image from "next/image";
import { Suspense } from "react";

/** Props for a single service card. */
interface ServiceCardProps {
	/** Card title. */
	title: string;
	/** Descriptive text. */
	text: string;
	/** URL or path to the service icon image. */
	icon: string;
}

/**
 * Service card component.
 *
 * Renders a decorative icon image (empty `alt`, since the title right next to
 * it already names the service), title, and description for a single service
 * offering. Uses a horizontal layout with a compact icon (matching TechCards
 * sizing) and the text content beside it.
 */
const ServiceCard = ({ title, text, icon }: ServiceCardProps) => {
	return (
		<div className="flex flex-row items-start gap-4 w-full max-w-lg p-4 surface-cards h-full">
			<Suspense fallback="Loading...">
				<div className="shrink-0  rounded-md">
					<Image
						src={icon}
						alt=""
						width={64}
						height={64}
						className="service-card-icon"
					/>
				</div>
			</Suspense>
			<div className="min-w-0 overflow-hidden text-left">
				<h3 className="capitalize text-xl font-semibold">{title}</h3>
				<small className="block text-(--text-tertiary) text-sm mt-1">{text}</small>
			</div>
		</div>
	);
};
export default ServiceCard;
