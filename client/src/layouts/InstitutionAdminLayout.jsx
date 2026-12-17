import { NavLink, Outlet } from "react-router-dom";
import "../styles/superadmin.css";

const links = [
  ["support", "Support & Reports"],
];

export default function InstitutionAdminLayout() {
  return (
    <div className="sa">
      <aside>
        <h2>Institution Admin</h2>
        {links.map(([to, label]) => (
          <NavLink key={to} to={`/institution-admin/${to}`}>
            {label}
          </NavLink>
        ))}
        <NavLink to="/superadmin/support">Super Admin Support</NavLink>
      </aside>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
