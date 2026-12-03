import { Show, UserButton } from "@clerk/tanstack-react-start";
import { Link } from "@tanstack/react-router";
import { LayoutGrid, LogIn, Plus } from "lucide-react";
import React from "react";

export const Navbar = () => {
	return (
		<nav className="navbar">
			<div className="flex items-center gap-8">
				<div className="brand">
					<div className="mark">
						<div className="glyph"></div>
					</div>
					<Link to="/">
						<span>Skilld</span>
					</Link>
				</div>

				<div className="hidden items-center gap-6 text-sm font-medium sm:flex">
					<Link
						to="/skills"
						className="text-text-muted transition-colors hover:text-foreground [&.active]:text-foreground"
					>
						Explore
					</Link>
					<Link
						to="/skills"
						search={{ saved: true }}
						className="text-text-muted transition-colors hover:text-foreground"
					>
						Saved
					</Link>
					<Link
						to="/skills"
						search={{ mine: true }}
						className="text-text-muted transition-colors hover:text-foreground"
					>
						Dashboard
					</Link>
				</div>
			</div>

			<div className="actions">
				<Show when="signed-in">
					<Link
						to="/skills/new"
						className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-secondary"
					>
						<Plus size={14} />
						<span>Submit Skill</span>
					</Link>
					<Link
						to="/skills"
						className="btn btn-primary inline-flex items-center gap-1.5 text-xs"
					>
						<LayoutGrid size={14} />
						<span>Workspace</span>
					</Link>
					<UserButton />
				</Show>

				<Show when="signed-out">
					<Link
						to="/sign-in/$"
						params={{ _splat: "" }}
						className="btn btn-primary"
					>
						<LogIn size={16} />
						<span>Sign In</span>
					</Link>
				</Show>
			</div>
		</nav>
	);
};
