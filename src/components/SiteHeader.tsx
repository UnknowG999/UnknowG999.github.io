import Link from "next/link";
import { Briefcase, Code2, FolderGit2, Mail, FileText, LayoutGrid } from "lucide-react";
import { profile } from "@/src/content/profile";
import { withBase } from "@/lib/basePath";
import { ThemeToggle } from "@/components/ThemeToggle";

export function SiteHeader() {
  return (
    <header className="site-head">
      <div className="wrap head-inner">
        <Link href="/" className="brand" aria-label={`${profile.name} · home`}>
          <span className="brand-mark" aria-hidden="true">
            <FolderGit2 size={15} strokeWidth={2} />
          </span>
          <span className="brand-name">{profile.name}</span>
        </Link>

        <nav className="nav" aria-label="Primary">
          <a href="/#work">
            <LayoutGrid size={14} aria-hidden="true" />
            Work
          </a>
          <a href={withBase("/projects/")}>
            <FolderGit2 size={14} aria-hidden="true" />
            Index
          </a>
          <a className="nav-opt" href="/#experience">
            <Briefcase size={14} aria-hidden="true" />
            Experience
          </a>
          <a className="nav-opt" href="/#contact">
            <Mail size={14} aria-hidden="true" />
            Contact
          </a>
          <a className="nav-cta" href={withBase("/resume/")}>
            <FileText size={14} aria-hidden="true" />
            Résumé
          </a>
          <a className="nav-opt nav-icon" href={profile.githubUrl} target="_blank" rel="noopener noreferrer" aria-label="GitHub">
            <Code2 size={15} aria-hidden="true" />
          </a>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
