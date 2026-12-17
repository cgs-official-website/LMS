import { Stats, Table, money } from "./ui";

const signups = [
  { id: 1, name: "Green Valley College", type: "Organization", date: "2026-12-12" },
  { id: 2, name: "Priya S", type: "Learner", date: "2026-12-11" },
];

export default function Dashboard() {
  return (<>
    <h1>Dashboard</h1>
    <Stats items={[["Organizations", 18], ["Users", 2450], ["Courses", 132], ["Revenue", money(485000)]]} />
    <h3>Recent sign-ups</h3>
    <Table cols={[["name", "Name"], ["type", "Type"], ["date", "Date"]]} rows={signups} />
  </>);
}
