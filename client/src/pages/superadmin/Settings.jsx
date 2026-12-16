import { useState } from "react";
import { Form } from "./ui";

const sections = [
  ["Branding", [["platform", "Platform name"], ["color", "Brand color", "color"]]],
  ["Email / SMS", [["host", "SMTP host"], ["sender", "Sender email", "email"], ["sms", "SMS sender ID"]]],
  ["Payment gateway", [["provider", "Provider", ["Razorpay", "Stripe"]], ["key", "Public key"], ["secret", "Secret key", "password"]]],
  ["Profile", [["name", "Your name"], ["email", "Your email", "email"]]],
];

export default function Settings() {
  const [note, setNote] = useState("");
  return (<>
    <h1>Settings</h1>
    <p role="status">{note}</p>
    {sections.map(([title, fields]) => (
      <section key={title}>
        <h3>{title}</h3>
        <Form fields={fields} initial={{ color: "#0b1d3a" }} onSave={() => setNote(`Demo only: ${title} is not stored until the API is connected.`)} />
      </section>
    ))}
  </>);
}
