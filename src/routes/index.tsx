import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Terminal } from "lucide-react";
import SkillCard from "#/components/SkillCard";
import { createSeoMeta } from "#/lib/seo";
import { skillsQueryOptions } from "../queries/skills";

export const Route = createFileRoute("/")({
	component: Home,
	head: () => ({
		meta: createSeoMeta({
			title: "Skilld - Reusable AI Agent Skills",
			description:
				"Discover and publish reusable agent skills, prompts, and workflows from the Skilld registry.",
		}),
	}),
	loader: ({ context }) => {
		return context.queryClient.ensureQueryData(skillsQueryOptions);
	},
});

function Home() {
	const { data: skills } = useSuspenseQuery(skillsQueryOptions);
	return (
		<div id="home">
			<section className="hero">
				<div className="copy">
					<h1>
						The Registry for <br />
						<span className="text-gradient">Agentic Intelligence</span>
					</h1>
					<p>
						A high-performance, registry for procedural agent skills. Discover,
						publish, and operate reusable agent capabilities from a route-driven
						workspace.
					</p>
				</div>
				<div className="actions">
					<Link to="/skills" className="btn btn-primary">
						<Terminal size={18} />
						<span>Browse Registry</span>
					</Link>
					<Link to="/skills/new" className="btn btn-secondary">
						<Terminal size={18} />
						Publish Skill
					</Link>
				</div>
			</section>
			<section className="latest">
				<div className="space-y-2">
					<h2>
						Recent Created <span className="text-gradient">Skills</span>
					</h2>
					<p>
						{" "}
						Latest skills loaded from database in descending creation order.
					</p>
				</div>
				<div>
					{skills.length > 0 ? (
						skills.map((skill) => <SkillCard key={skill.id} {...skill} />)
					) : (
						<p>No skills found.</p>
					)}
				</div>
			</section>
		</div>
	);
}
