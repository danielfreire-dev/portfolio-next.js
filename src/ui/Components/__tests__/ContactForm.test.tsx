import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderWithProviders, screen, fireEvent, waitFor, act } from "@/test/test-utils";

// Mock lib/server actions before anything imports them
vi.mock("@/lib/submitContact", () => ({
	submitContact: vi.fn().mockResolvedValue({ success: true }),
}));

import ContactForm from "@/ui/Components/ContactForm";
import { submitContact } from "@/lib/submitContact";

// Mock next-intl
vi.mock("next-intl", () => ({
	useTranslations: (namespace?: string) => {
		const messages: Record<string, Record<string, string>> = {
			contact: {
				firstName: "First Name",
				lastName: "Last Name",
				email: "E-mail",
				phone: "Phone",
				message: "Message",
				btn: "Send",
				required: "Required",
				privacyPolicyCheck: "I agree to the",
				privacy: "Privacy Policy",
				pageTitle: "Contact Page",
				"farewell.title": "Thank You!",
				"farewell.text": "We'll be in touch.",
			},
		};
		const t = (key: string): string => (namespace && messages[namespace]?.[key]) ?? key;
		t.rich = (key: string, tags: Record<string, (chunks: React.ReactNode) => React.ReactNode>) => tags.email(key);
		return t;
	},
	NextIntlClientProvider: ({ children }: { children: React.ReactNode }) => children as React.ReactElement,
}));

// Mock next-turnstile — captures props and auto-fires onLoad asynchronously
// to simulate the real Cloudflare Turnstile widget loading behavior.
// The Turnstile component is always mounted (hidden via CSS until loaded),
// so the mock will always receive and fire onLoad.
// Uses setTimeout (macrotask) rather than queueMicrotask so test assertions
// run before the onLoad callback triggers.
let lastTurnstileProps: Record<string, unknown> = {};
let shouldAutoLoadTurnstile = true;
let turnstileRenderCount = 0;
vi.mock("next-turnstile", () => ({
	Turnstile: (props: Record<string, unknown>) => {
		lastTurnstileProps = props;
		turnstileRenderCount++;
		const { onVerify, onLoad } = props;
		if (shouldAutoLoadTurnstile && typeof onLoad === "function") {
			setTimeout(() => (onLoad as () => void)(), 0);
		}
		return (
			<div data-testid="turnstile-mock">
				<button
					type="button"
					data-testid="turnstile-verify-btn"
					onClick={() => {
						if (typeof onVerify === "function") onVerify("mock-token");
					}}>
					Verify
				</button>
			</div>
		);
	},
}));

// Mock the Zustand store
const mockSetValue = vi.fn();
let mockIsDarkStore = false;

vi.mock("@/stores/theme-store", () => ({
	useThemeStore: () => ({
		isDarkStore: mockIsDarkStore,
		setValue: mockSetValue,
	}),
}));

// Mock the locale-aware Link (renders a plain anchor with the internal route key)
vi.mock("@/i18n/navigation", () => ({
	Link: ({ children, href, target, rel }: { children: React.ReactNode; href: string; target?: string; rel?: string }) => (
		<a
			href={href}
			target={target}
			rel={rel}>
			{children}
		</a>
	),
}));

// Mock ContactFarewell
vi.mock("@/ui/Components/ContactFarewell", () => ({
	default: ({ submitted }: { submitted: boolean }) => (
		<div
			data-testid="farewell"
			data-submitted={submitted}>
			{submitted ? "Thank you!" : ""}
		</div>
	),
}));

const MOCK_SITE_KEY = "0x4AAAAAABx80K-mxQMUUheL";

/** Fills every required field with a valid value. */
function fillValidForm() {
	fireEvent.change(screen.getByLabelText(/First Name/), { target: { value: "John" } });
	fireEvent.change(screen.getByLabelText(/E-mail/), { target: { value: "john@example.com" } });
	fireEvent.change(screen.getByLabelText(/Message/), { target: { value: "Hello!" } });
	fireEvent.click(screen.getByLabelText(/I agree to the/));
}

describe("ContactForm", () => {
	beforeEach(() => {
		mockIsDarkStore = false;
		mockSetValue.mockClear();
		lastTurnstileProps = {};
		shouldAutoLoadTurnstile = true;
		turnstileRenderCount = 0;
		vi.clearAllMocks();
		vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", MOCK_SITE_KEY);
		global.fetch = vi.fn().mockResolvedValue({ ok: true });
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	describe("rendering", () => {
		it("should render the Turnstile skeleton while Turnstile has not loaded", () => {
			renderWithProviders(<ContactForm />);
			// Synchronously after render: onLoad is scheduled via setTimeout,
			// so skeleton is in the document and Turnstile mock is wrapped
			// in a div.hidden (display:none) container.
			expect(screen.getByTestId("turnstile-skeleton")).toBeInTheDocument();
			// Turnstile mock is always mounted but hidden via CSS until loaded
			const turnstileMock = screen.getByTestId("turnstile-mock");
			expect(turnstileMock.closest(".hidden")).toBeTruthy();
		});

		it("should replace the skeleton with the Turnstile widget after onLoad fires", async () => {
			renderWithProviders(<ContactForm />);

			// Initially skeleton is in the document, Turnstile is hidden
			expect(screen.getByTestId("turnstile-skeleton")).toBeInTheDocument();
			const turnstileMock = screen.getByTestId("turnstile-mock");
			expect(turnstileMock.closest(".hidden")).toBeTruthy();

			// Wait for the setTimeout onLoad to fire and React to re-render
			await waitFor(() => {
				expect(screen.queryByTestId("turnstile-skeleton")).not.toBeInTheDocument();
			});

			// Now the Turnstile mock should no longer be wrapped in a .hidden container
			expect(turnstileMock.closest(".hidden")).toBeFalsy();
		});

		it("should pass a non-empty siteKey to Turnstile (prevents silent production failure)", async () => {
			renderWithProviders(<ContactForm />);
			// onLoad fires asynchronously via queueMicrotask — wait for it
			await waitFor(() => {
				expect(screen.queryByTestId("turnstile-skeleton")).not.toBeInTheDocument();
			});
			expect(lastTurnstileProps.siteKey).toBe(MOCK_SITE_KEY);
		});

		it("should render the first name field (required)", () => {
			renderWithProviders(<ContactForm />);
			expect(screen.getByLabelText(/First Name/)).toBeInTheDocument();
			expect(screen.getByLabelText(/First Name/)).toBeRequired();
		});

		it("should render the last name field", () => {
			renderWithProviders(<ContactForm />);
			expect(screen.getByLabelText(/Last Name/)).toBeInTheDocument();
		});

		it("should render the email field (required)", () => {
			renderWithProviders(<ContactForm />);
			expect(screen.getByLabelText(/E-mail/)).toBeInTheDocument();
			expect(screen.getByLabelText(/E-mail/)).toBeRequired();
		});

		it("should render the phone field", () => {
			renderWithProviders(<ContactForm />);
			expect(screen.getByLabelText(/Phone/)).toBeInTheDocument();
		});

		it("should render the message textarea (required)", () => {
			renderWithProviders(<ContactForm />);
			expect(screen.getByLabelText(/Message/)).toBeInTheDocument();
			expect(screen.getByLabelText(/Message/)).toBeRequired();
		});

		it("should render the privacy policy checkbox", () => {
			renderWithProviders(<ContactForm />);
			expect(screen.getByLabelText(/I agree to the/)).toBeInTheDocument();
		});

		it("should open the privacy policy in a new tab via the localized route", () => {
			renderWithProviders(<ContactForm />);
			const link = screen.getByText("Privacy Policy").closest("a");
			expect(link).toHaveAttribute("href", "/privacy-policy");
			expect(link).toHaveAttribute("target", "_blank");
		});

		it("should keep the submit button focusable and describe the pending security check", async () => {
			renderWithProviders(<ContactForm />);
			await waitFor(() => {
				expect(screen.queryByTestId("turnstile-skeleton")).not.toBeInTheDocument();
			});
			const button = screen.getByRole("button", { name: "Send" });
			expect(button).toBeEnabled();
			expect(button).toHaveAccessibleDescription("errors.turnstileRequired");
		});

		it("should render the required fields note", () => {
			renderWithProviders(<ContactForm />);
			expect(screen.getByText("Required")).toBeInTheDocument();
		});
	});

	describe("Turnstile verification", () => {
		it("should explain the missing security check instead of sending", async () => {
			vi.mocked(submitContact).mockClear();
			renderWithProviders(<ContactForm />);
			await waitFor(() => {
				expect(screen.queryByTestId("turnstile-skeleton")).not.toBeInTheDocument();
			});

			fillValidForm();
			fireEvent.click(screen.getByRole("button", { name: "Send" }));
			expect(screen.getByRole("alert")).toHaveTextContent("errors.turnstileNotVerified");
			expect(submitContact).not.toHaveBeenCalled();

			// Passing the check clears the message and the reminder.
			fireEvent.click(screen.getByTestId("turnstile-verify-btn"));
			expect(screen.queryByRole("alert")).not.toBeInTheDocument();
			expect(screen.getByRole("status")).toBeEmptyDOMElement();
		});

		it("should keep a server error on screen when the widget reloads and verifies again", async () => {
			vi.mocked(submitContact).mockResolvedValueOnce({ success: false, error: "Server says no" });
			renderWithProviders(<ContactForm />);
			await waitFor(() => {
				expect(screen.queryByTestId("turnstile-skeleton")).not.toBeInTheDocument();
			});

			fillValidForm();
			fireEvent.click(screen.getByTestId("turnstile-verify-btn"));
			fireEvent.click(screen.getByRole("button", { name: "Send" }));
			expect(await screen.findByRole("alert")).toHaveTextContent("Server says no");

			act(() => (lastTurnstileProps.onLoad as () => void)());
			fireEvent.click(screen.getByTestId("turnstile-verify-btn"));
			expect(screen.getByRole("alert")).toHaveTextContent("Server says no");
		});
	});

	describe("Turnstile unavailable", () => {
		beforeEach(() => {
			vi.useFakeTimers();
			shouldAutoLoadTurnstile = false;
		});
		afterEach(() => {
			vi.useRealTimers();
		});

		it("should replace the skeleton with a status message and an email link after 10 seconds", () => {
			renderWithProviders(<ContactForm />);
			const status = screen.getByRole("status");
			expect(status).toBeEmptyDOMElement();

			act(() => {
				vi.advanceTimersByTime(10_000);
			});
			expect(screen.queryByTestId("turnstile-skeleton")).not.toBeInTheDocument();
			expect(status).toHaveTextContent("errors.turnstileUnavailable");
			expect(screen.getByRole("link", { name: "errors.writeInstead" })).toHaveAttribute(
				"href",
				"mailto:hello@daniel-freire.com",
			);

			// A late load recovers without a page refresh.
			act(() => (lastTurnstileProps.onLoad as () => void)());
			expect(status).toHaveTextContent("errors.turnstileRequired");
		});

		it("should give the same explanation as an alert when the visitor presses send", () => {
			vi.mocked(submitContact).mockClear();
			renderWithProviders(<ContactForm />);
			fillValidForm();
			fireEvent.click(screen.getByRole("button", { name: "Send" }));

			expect(screen.getByRole("alert")).toHaveTextContent("errors.turnstileUnavailable");
			expect(screen.getByRole("link", { name: "errors.writeInstead" })).toBeInTheDocument();
			expect(submitContact).not.toHaveBeenCalled();
		});
	});

	describe("form submission", () => {
		it("should mark the submit button as disabled and ignore repeat presses during submission", async () => {
			vi.mocked(submitContact).mockClear();
			vi.mocked(submitContact).mockReturnValueOnce(new Promise(() => {}));
			renderWithProviders(<ContactForm />);

			await waitFor(() => {
				expect(screen.queryByTestId("turnstile-skeleton")).not.toBeInTheDocument();
			});

			fireEvent.click(screen.getByTestId("turnstile-verify-btn"));
			const submitBtn = screen.getByRole("button", { name: "Send" });

			fireEvent.change(screen.getByLabelText(/First Name/), {
				target: { value: "John" },
			});
			fireEvent.change(screen.getByLabelText(/E-mail/), {
				target: { value: "john@example.com" },
			});
			fireEvent.change(screen.getByLabelText(/Message/), {
				target: { value: "Hello!" },
			});
			fireEvent.click(screen.getByLabelText(/I agree to the/));

			const form = submitBtn.closest("form")!;
			fireEvent.submit(form);

			await waitFor(() => {
				expect(submitBtn).toHaveAttribute("aria-disabled", "true");
			});
			fireEvent.submit(form);
			expect(submitContact).toHaveBeenCalledTimes(1);
		});

		it("should show farewell message after successful submission", async () => {
			renderWithProviders(<ContactForm />);

			await waitFor(() => {
				expect(screen.queryByTestId("turnstile-skeleton")).not.toBeInTheDocument();
			});

			fireEvent.click(screen.getByTestId("turnstile-verify-btn"));
			const submitBtn = screen.getByRole("button", { name: "Send" });

			fireEvent.change(screen.getByLabelText(/First Name/), {
				target: { value: "John" },
			});
			fireEvent.change(screen.getByLabelText(/E-mail/), {
				target: { value: "john@example.com" },
			});
			fireEvent.change(screen.getByLabelText(/Message/), {
				target: { value: "Hello!" },
			});
			fireEvent.click(screen.getByLabelText(/I agree to the/));

			const form = submitBtn.closest("form")!;
			fireEvent.submit(form);

			await waitFor(() => {
				const farewell = screen.getByTestId("farewell");
				expect(farewell).toHaveAttribute("data-submitted", "true");
			});

			expect(submitContact).toHaveBeenCalledWith("mock-token", expect.any(Object));
		});
	});

	describe("field errors", () => {
		const getForm = () => screen.getByLabelText(/First Name/).closest("form")!;

		it("shows a message for each empty required field on submit and focuses the first", async () => {
			renderWithProviders(<ContactForm />);
			fireEvent.submit(getForm());

			const firstName = screen.getByLabelText(/First Name/);
			await waitFor(() => expect(firstName).toHaveFocus());

			for (const [label, key] of [
				[/First Name/, "firstName"],
				[/E-mail/, "email"],
				[/Message/, "message"],
				[/I agree to the/, "privacy"],
			] as const) {
				const field = screen.getByLabelText(label);
				expect(field).toHaveAttribute("aria-invalid", "true");
				expect(field).toHaveAccessibleDescription(`errors.fields.${key}`);
			}
			expect(submitContact).not.toHaveBeenCalled();
		});

		it("distinguishes an invalid email from a missing one", async () => {
			renderWithProviders(<ContactForm />);
			const email = screen.getByLabelText(/E-mail/);
			fireEvent.change(email, { target: { value: "not-an-email" } });
			fireEvent.blur(email);

			await waitFor(() => expect(email).toHaveAccessibleDescription("errors.fields.emailInvalid"));
		});

		it("does not flag an untouched field on blur", () => {
			renderWithProviders(<ContactForm />);
			const firstName = screen.getByLabelText(/First Name/);
			fireEvent.blur(firstName);
			expect(firstName).not.toHaveAttribute("aria-invalid");
		});

		it("clears the message once the field is corrected", async () => {
			renderWithProviders(<ContactForm />);
			fireEvent.submit(getForm());
			const firstName = screen.getByLabelText(/First Name/);
			await waitFor(() => expect(firstName).toHaveAttribute("aria-invalid", "true"));

			fireEvent.change(firstName, { target: { value: "John" } });

			await waitFor(() => expect(firstName).not.toHaveAttribute("aria-invalid"));
			expect(screen.queryByText("errors.fields.firstName")).not.toBeInTheDocument();
		});
	});

	describe("form hidden state", () => {
		it("should hide the form when submission is completed", async () => {
			renderWithProviders(<ContactForm />);

			await waitFor(() => {
				expect(screen.queryByTestId("turnstile-skeleton")).not.toBeInTheDocument();
			});

			fireEvent.click(screen.getByTestId("turnstile-verify-btn"));
			const submitBtn = screen.getByRole("button", { name: "Send" });

			fireEvent.change(screen.getByLabelText(/First Name/), {
				target: { value: "John" },
			});
			fireEvent.change(screen.getByLabelText(/E-mail/), {
				target: { value: "john@example.com" },
			});
			fireEvent.change(screen.getByLabelText(/Message/), {
				target: { value: "Hello!" },
			});
			fireEvent.click(screen.getByLabelText(/I agree to the/));

			const form = submitBtn.closest("form")!;
			fireEvent.submit(form);

			await waitFor(() => {
				expect(form).toHaveClass("hidden");
			});
		});
	});

	describe("Turnstile load retry", () => {
		it("should retry at 3s then every 6s by rotating the key, and stop after onLoad", () => {
			vi.useFakeTimers();
			shouldAutoLoadTurnstile = false;

			renderWithProviders(<ContactForm />);

			// Initial mount — capture how many times Turnstile has rendered
			const initialRenders = turnstileRenderCount;

			// 3-second first retry — should bump key, causing a remount
			act(() => {
				vi.advanceTimersByTime(3000);
			});
			expect(turnstileRenderCount).toBeGreaterThan(initialRenders);
			const rendersAfter3s = turnstileRenderCount;

			// 6-second second retry — another remount
			act(() => {
				vi.advanceTimersByTime(6000);
			});
			expect(turnstileRenderCount).toBeGreaterThan(rendersAfter3s);

			// Simulate Turnstile finally loading
			act(() => {
				if (typeof lastTurnstileProps.onLoad === "function") {
					(lastTurnstileProps.onLoad as () => void)();
				}
			});

			const rendersAfterLoad = turnstileRenderCount;

			// Advance another 6s — polling should be stopped, no more remounts
			act(() => {
				vi.advanceTimersByTime(6000);
			});
			expect(turnstileRenderCount).toBe(rendersAfterLoad);

			vi.useRealTimers();
		});
	});
});
