import { Link, useNavigate } from "@tanstack/react-router";
import {
	ArrowBigUp,
	ArrowUp,
	ArrowUpRight,
	Bookmark,
	Check,
	Copy,
	MessageSquare,
} from "lucide-react";
import { useState } from "react";
import { useBookmarks } from "#/hooks/useBookmarks";
import { useUpvotes } from "#/hooks/useUpvotes";
import type { Skill } from "#/types/skill";

const SkillCard = ({
	id,
	author,
	tags,
	install_command,
	created_at,
	title,
	description,
	upvote_count = 0,
	comment_count = 0,
}: Skill) => {
	const [copied, setCopied] = useState(false);
	const navigate = useNavigate();
	const { isSaved, toggleBookmark, isSignedIn } = useBookmarks();
	const bookmarked = isSaved(id);
	const { isUpvoted, toggleUpvote } = useUpvotes();
	const upvoted = isUpvoted(id);

	const handleCopy = (e: React.MouseEvent<HTMLButtonElement>) => {
		e.stopPropagation();
		navigator.clipboard.writeText(install_command);
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	};

	const handleBookmark = (e: React.MouseEvent<HTMLButtonElement>) => {
		e.preventDefault();
		e.stopPropagation();
		if (!isSignedIn) {
			navigate({ to: "/sign-in/$", params: { _splat: "" } });
			return;
		}
		toggleBookmark(id);
	};

	const handleUpvote = (e: React.MouseEvent<HTMLButtonElement>) => {
		e.preventDefault();
		e.stopPropagation();
		if (!isSignedIn) {
			navigate({ to: "/sign-in/$", params: { _splat: "" } });
			return;
		}
		toggleUpvote(id);
	};

	const authorName = author?.username || "Anonymous";
	const authorAvatar = author?.image_url || "/logo512.png";
	const primaryTag = tags[0] ?? "skill";

	return (
		<article className="skill-card">
			<Link
				to="/skills/$skillId"
				params={{ skillId: id }}
				tabIndex={-1}
				aria-label={`Open ${title}`}
				className="overlay"
			/>
			<div className="chrome">
				<div className="chrome-bar">
					<div className="lights">
						<div className="light red"></div>
						<div className="light amber"></div>
						<div className="light green"></div>
					</div>
					<div className="host">registry.sh</div>
				</div>
			</div>
			<div className="body">
				<div className="meta">
					<div className="author">
						<img
							src={authorAvatar}
							alt={`${authorName} avatar`}
							className="avatar"
						/>
						<div className="author-copy">
							<p>{authorName}</p>
							<p>{new Date(created_at).toLocaleDateString()}</p>
						</div>
					</div>
					<p className="category">{primaryTag}</p>
				</div>
				<div className="summary">
					<Link
						to="/skills/$skillId"
						params={{ skillId: id }}
						className="title-link"
					>
						<h3>{title}</h3>
					</Link>
					<p>{description}</p>
				</div>
				<div className="command">
					<div className="command-copy">
						<span>{">_"}</span>
						<p>{install_command}</p>
					</div>
					<button
						type="button"
						className="copy"
						onClick={handleCopy}
						aria-label="Copy install command"
					>
						{copied ? <Check size={16} /> : <Copy size={16} />}
					</button>
				</div>
				<div className="footer">
					<div className="flex items-center gap-3.5">
						<button
							type="button"
							onClick={handleUpvote}
							aria-label={upvoted ? "Remove upvote" : "Upvote skill"}
							className={`relative z-20 inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium transition-colors ${
								upvoted
									? "bg-primary/15 text-primary"
									: "text-text-muted hover:bg-secondary hover:text-foreground"
							}`}
						>
							<ArrowUp size={13} />
							<span>{upvote_count}</span>
						</button>

						<Link
							to="/skills/$skillId"
							params={{ skillId: id }}
							hash="comments"
							className="relative z-20 inline-flex items-center gap-1 text-text-muted transition-colors hover:text-foreground"
						>
							<MessageSquare size={13} />
							<span>{comment_count}</span>
						</Link>
					</div>
					<div className="actions">
						<Link
							to="/skills/$skillId"
							params={{ skillId: id }}
							className="open"
							title={`Open ${title}`}
						>
							<span>Open</span>
							<ArrowUpRight size={14} />
						</Link>
						<button
							type="button"
							onClick={handleBookmark}
							aria-label={bookmarked ? "Remove bookmark" : "Bookmark skill"}
							className={`relative z-20 rounded p-1 transition-colors ${
								bookmarked
									? "text-primary"
									: "text-text-muted hover:text-primary"
							}`}
						>
							<Bookmark
								size={14}
								className={bookmarked ? "fill-primary" : ""}
							/>
						</button>
					</div>
				</div>
			</div>
		</article>
	);
};

export default SkillCard;
