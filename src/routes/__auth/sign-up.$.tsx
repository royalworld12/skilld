import { SignUp } from "@clerk/tanstack-react-start";
import { createFileRoute } from "@tanstack/react-router";
import { createSeoMeta } from "#/lib/seo";

export const Route = createFileRoute("/__auth/sign-up/$")({
	head: () => ({
		meta: createSeoMeta({
			title: "Create an Account | Skilld",
			description:
				"Create a Skilld account to save and publish AI agent skills.",
			noindex: true,
		}),
	}),
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<section id="sign-up">
			<SignUp
				routing="path"
				path="/sign-up"
				signInUrl="/sign-in"
				fallbackRedirectUrl={"/"}
			></SignUp>
		</section>
	);
}
