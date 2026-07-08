import { NavLink } from "react-router-dom";

const links = [
  { to: "/", label: "Dashboard", icon: "grid" },
  { to: "/products", label: "Products", icon: "box" },
  { to: "/suppliers", label: "Suppliers", icon: "truck" },
  { to: "/orders", label: "Orders", icon: "list" },
];

function Icon({ name }) {
  const common = {
    className: "nav-icon",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };
  switch (name) {
    case "grid":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="7" rx="1.2" />
          <rect x="14" y="3" width="7" height="7" rx="1.2" />
          <rect x="3" y="14" width="7" height="7" rx="1.2" />
          <rect x="14" y="14" width="7" height="7" rx="1.2" />
        </svg>
      );
    case "box":
      return (
        <svg {...common}>
          <path d="M21 8l-9-5-9 5 9 5 9-5z" />
          <path d="M3 8v8l9 5 9-5V8" />
          <path d="M12 13v8" />
        </svg>
      );
    case "truck":
      return (
        <svg {...common}>
          <rect x="1" y="6" width="14" height="10" rx="1" />
          <path d="M15 10h4l3 3v3h-7z" />
          <circle cx="6" cy="18" r="1.6" />
          <circle cx="17.5" cy="18" r="1.6" />
        </svg>
      );
    case "list":
      return (
        <svg {...common}>
          <path d="M9 6h11" />
          <path d="M9 12h11" />
          <path d="M9 18h11" />
          <path d="M4 6h.01" />
          <path d="M4 12h.01" />
          <path d="M4 18h.01" />
        </svg>
      );
    default:
      return null;
  }
}

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">SR</div>
        <div>
          <div className="brand-text">Stockroom</div>
          <div className="brand-sub">INV·ORDER·MGMT</div>
        </div>
      </div>

      <nav className="nav-group">
        <div className="nav-label">Operations</div>
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.to === "/"}
            className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}
          >
            <Icon name={l.icon} />
            {l.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        Inventory & Order Management System
        <br />
        FastAPI · PostgreSQL · React
      </div>
    </aside>
  );
}
