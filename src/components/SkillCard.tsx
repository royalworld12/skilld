import { Link, useNavigate } from "@tanstack/react-router";
import {
	ArrowBigUp,
	ArrowUpRight,
	Bookmark,
	Check,
	Copy,
	MessageSquare,
} from "lucide-react";
import { useState } from "react";
import type { Skill } from "#/types/skill";
import { useBookmarks } from "#/hooks/useBookmarks";

const SkillCard = ({
	id,
	author,
	tags,
	install_command,
	created_at,
	title,
	description,
}: Skill) => {
	const [copied, setCopied] = useState(false);
    const navigate = useNavigate();
const { isSaved, toggleBookmark, isSignedIn } = useBookmarks();
const bookmarked = isSaved(id);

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
					<div className="stats">
						<button type="button" className="upvote" disabled>
							<ArrowBigUp size={16} fill="currentColor" />
							<span>{tags.length}</span>
						</button>
						<div className="comments">
							<MessageSquare size={14} />
							<span>{author ? 1 : 0}</span>
						</div>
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
	<Bookmark size={14} className={bookmarked ? "fill-primary" : ""} />
</button>
					</div>
				</div>
			</div>
		</article>
	);
};

export default SkillCard;
