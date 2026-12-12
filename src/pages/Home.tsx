import styled from "styled-components";
import Terminal from "@/components/Terminal";

const Window = styled.main`
  min-height: 100dvh;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 238px;
  grid-template-rows: 32px 1fr;
  overflow: hidden;
  background: ${({ theme }) => theme.colors.body};

  @media (max-width: 760px) { grid-template-columns: minmax(0, 1fr); }
`;
const Tabbar = styled.header`
  grid-column: 1;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 0 9px;
  color: ${({ theme }) => theme.colors.text[200]};
  font: 13px/1.15 system-ui, sans-serif;

  strong { color: ${({ theme }) => theme.colors.text[100]}; font-weight: 600; }
`;
const LocalBadge = styled.span`
  width: 65px;
  height: 18px;
  display: grid;
  place-items: center;
  border-radius: 12px;
  background: #6855ef;
  color: white;
  svg { width: 16px; height: 13px; }
`;
const Pane = styled.div`
  grid-column: 1;
  min-width: 0;
  min-height: 0;
  align-self: start;
`;
const Sidebar = styled.aside`
  grid-column: 2;
  grid-row: 1 / -1;
  border-left: 1px solid ${({ theme }) => theme.colors.text[300]}32;
  background: color-mix(in srgb, ${({ theme }) => theme.colors.body}, black 3%);
  font: 13px/1.35 system-ui, sans-serif;
  padding: 12px 9px;

  @media (max-width: 760px) { display: none; }

  h2 { margin: 31px 8px 8px; color: ${({ theme }) => theme.colors.text[300]}; font-size: 11px; font-weight: 600; }
  nav { display: grid; gap: 4px; }
  a { display: flex; gap: 7px; align-items: center; padding: 7px 8px; border-radius: 20px; color: inherit; text-decoration: none; }
  a[aria-current], a:hover { background: ${({ theme }) => theme.colors.text[300]}20; }
  img { width: 16px; height: 16px; flex: 0 0 16px; object-fit: contain; }
  .auth-lock { margin-inline-start: auto; color: ${({ theme }) => theme.colors.text[200]}; flex: none; }
  .auth-lock svg { width: 13px; height: 13px; }
  .indicator { font: 11px/1.3 Menlo, monospace; color: ${({ theme }) => theme.colors.text[200]}; }
`;

const projectShortcuts: { label: string; url: string; icon: string; requiresAuth?: boolean }[] = [
  { label: "3D print monitor", url: "https://print.nikkdev.com/", icon: "print.svg" },
  { label: "Nguyen Talk", url: "https://nguyentalk.com/", icon: "nguyen-talk.png" },
  { label: "Cokie", url: "https://cokie.store/", icon: "cokie.png" },
  { label: "Running", url: "https://running.nikkdev.com/", icon: "running.png", requiresAuth: true },
];

const Home = () => (
  <Window>
    <Tabbar aria-label="Terminal tab">
      <LocalBadge aria-hidden="true"><svg viewBox="0 0 16 13" fill="none"><rect x="1" y="1" width="14" height="9" rx="1.5" stroke="currentColor"/><path d="M6 12h4M4 4l2 1.5L4 7m4 0h3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"/></svg></LocalBadge>
      <span><strong>›_ zsh</strong> ~/nikkdev.com</span>
    </Tabbar>
    <Pane><Terminal initialCommand="about" /></Pane>
    <Sidebar aria-label="Workspace">
      <h2>Nikk</h2>
      <nav aria-label="Workspace links">
        <a href="/" aria-current="page"><span className="indicator" aria-hidden="true">›_</span> Terminal portfolio</a>
        {projectShortcuts.map(({ label, url, icon, requiresAuth }) => (
          <a key={url} href={url} target="_blank" rel="noopener noreferrer">
            <img src={`/project-icons/${icon}`} width={16} height={16} alt="" />
            {label}
            {requiresAuth && (
              <span className="auth-lock" title="Sign-in required">
                <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
                  <path d="M5 7V5a3 3 0 0 1 6 0v2M8 10v1.5" strokeLinecap="round" />
                  <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
                </svg>
                <span className="sr-only"> (sign-in required)</span>
              </span>
            )}
          </a>
        ))}
      </nav>
    </Sidebar>
  </Window>
);

export default Home;
