import { Link } from "react-router";

export function LogoMark({ size = 30 }) {
  return (
    <span className="brand-mark" style={{ width: size, height: size }}>
      <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path d="M9 7h14v4H13.5v4H21v4h-7.5v6H9z" fill="#fff" />
        <circle cx="23" cy="22" r="2.4" fill="#A5B4FC" />
      </svg>
    </span>
  );
}

export function Logo({ to = "/" }) {
  return (
    <Link to={to} className="brand" style={{ padding: 0 }}>
      <LogoMark />
      <span className="brand-name">FOUNDRX</span>
    </Link>
  );
}
