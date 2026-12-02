import SkillCard from "#/components/SkillCard";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Terminal } from "lucide-react";

export const Route = createFileRoute("/")({ component: Home });

const skills: SkillRecord[] = [
	{
		id: "skl_01j9x8k2m4n7p9q1r3s5t7v9w",
		title: "React Router v7 Framework Migration",
		slug: "react-router-v7-migration",
		description:
			"Guides AI agents through upgrading legacy React Router v5/v6 apps to v7 framework mode, replacing Switch/Redirect with Routes, Navigate, and type-safe loaders.",
		category: "Frontend",
		tags: ["react", "react-router", "migration", "typescript"],
		installCommand: "pnpm dlx @tanstack/intent add react-router-v7-migration",
		createdAt: "2026-11-18T09:15:30.000Z",
		authorClerkId: "user_2p9K8mN4vL7xQ2wR5tY8zB1c",
		authorEmail: "arjun.mehta@devstudio.io",
	},
	{
		id: "skl_02b4c6d8e0f2g4h6j8k0m2n4p",
		title: "TanStack Query Optimistic UI Patterns",
		slug: "tanstack-query-optimistic-ui",
		description:
			"Implements cache invalidation, rollback handlers, and instant optimistic mutations for React 19 applications using TanStack Query v5.",
		category: "State & Data",
		tags: ["tanstack-query", "react", "caching", "mutations"],
		installCommand:
			"pnpm dlx @tanstack/intent add tanstack-query-optimistic-ui",
		createdAt: "2026-11-22T14:42:10.000Z",
		authorClerkId: "user_2q3W5eR7tY9uI1oP3aS5dF7g",
		authorEmail: "sara.lin@cloudnative.dev",
	},
	{
		id: "skl_03h5j7k9m1n3p5q7r9s1t3v5w",
		title: "Clerk + React Router Dark Mode Sync",
		slug: "clerk-react-router-dark-mode",
		description:
			"Synchronizes Tailwind CSS dark mode themes with ClerkProvider appearance props and persists user theme preferences across SSR routes.",
		category: "Authentication & UI",
		tags: ["clerk", "dark-mode", "tailwind", "react-router"],
		installCommand:
			"pnpm dlx @tanstack/intent add clerk-react-router-dark-mode",
		createdAt: "2026-11-28T18:05:45.000Z",
		authorClerkId: "user_2z8X6cV4bN2mK9jH7gF5dS3a",
		authorEmail: "dev@priyankasharma.in",
	},
	{
		id: "skl_04x6y8z0a2b4c6d8e0f2g4h6j",
		title: "MySQL Query & Index Optimizer",
		slug: "mysql-query-index-optimizer",
		description:
			"Analyzes complex JOINs, CASE aggregations, and EXPLAIN plans to recommend composite indexes and eliminate full-table scans in MySQL 8+.",
		category: "Database",
		tags: ["mysql", "sql", "performance", "indexing"],
		installCommand: "pnpm dlx @tanstack/intent add mysql-query-index-optimizer",
		createdAt: "2026-12-01T06:30:00.000Z",
		authorClerkId: "user_2m1N3bV5cX7zL9kJ2hG4fD6s",
		authorEmail: "rohan.kulkarni@dbcraft.co",
	},
	{
		id: "skl_05k7m9n1p3q5r7s9t1v3w5x7y",
		title: "Express & Mongoose Auth Boilerplate",
		slug: "express-mongoose-auth-boilerplate",
		description:
			"Scaffolds secure user registration and login endpoints using bcrypt password hashing, input validation, and clean Mongoose document serialization.",
		category: "Backend",
		tags: ["nodejs", "express", "mongoose", "bcrypt", "auth"],
		installCommand:
			"pnpm dlx @tanstack/intent add express-mongoose-auth-boilerplate",
		createdAt: null,
		authorClerkId: null,
		authorEmail: null,
	},
];

function Home() {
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
						skills.map((skill) => (
							<SkillCard key={skill.id} {...skill} />
						))) : (
            <p>No skills found.</p>
          )}
					</div>
			</section>
		</div>
	);
}
