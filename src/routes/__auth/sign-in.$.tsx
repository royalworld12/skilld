import { SignIn } from "@clerk/tanstack-react-start";
import { createFileRoute } from "@tanstack/react-router";
import { createSeoMeta } from "#/lib/seo";

export const Route = createFileRoute("/__auth/sign-in/$")({
	head: () => ({
		meta: createSeoMeta({
			title: "Sign In | Skilld",
			description: "Sign in to save skills and manage your Skilld account.",
			noindex: true,
		}),
	}),
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<section id="sign-in">
			<SignIn
				routing="path"
				path="/sign-in"
				signUpUrl="/sign-up"
				fallbackRedirectUrl={"/"}
			></SignIn>
		</section>
	);
}
