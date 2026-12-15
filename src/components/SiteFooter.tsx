import { Code2, Mail } from "lucide-react";
import { profile } from "@/src/content/profile";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-foot">
      <div className="wrap">
        <div className="foot">
          <p>
            &copy; {year} {profile.name}
          </p>
          <div className="foot-links">
            <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer">
              <Code2 size={13} aria-hidden="true" />
              GitHub
            </a>
            <a href={`mailto:${profile.email}`}>
              <Mail size={13} aria-hidden="true" />
              Email
            </a>
          </div>
          <p className="foot-built">Next.js · TypeScript · GitHub Pages</p>
        </div>
      </div>
    </footer>
  );
}
