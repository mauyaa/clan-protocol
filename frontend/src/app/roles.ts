/**
 * The ways into clan, on two sides of one switch. Individuals send, see what they've received, tip, or pay
 * privately; a business runs its team's tips, its people see their earnings, its customers tip, and payroll can
 * stay private. One list feeds the chooser, so the two sides can't drift apart. Each way says what it does in one
 * line, and has its own drawing (StartArt.tsx).
 */
export type Side = "individual" | "business";
export type WayArt = "send" | "money" | "scan" | "private" | "team" | "tips" | "table" | "agent";

export type Way = { href: string; title: string; line: string; art: WayArt; preview?: boolean };

export const WAYS: Record<Side, Way[]> = {
  individual: [
    { href: "/send", title: "Send", line: "Pay a group, to the exact cent.", art: "send" },
    { href: "/money", title: "My money", line: "Everything you've received.", art: "money" },
    { href: "/tip", title: "Tip", line: "Scan a code. See who it reaches.", art: "scan" },
    { href: "/confidential", title: "Pay privately", line: "Amounts only they can see.", art: "private", preview: true },
  ],
  business: [
    { href: "/merchant", title: "Your team", line: "Set the split once. That's it.", art: "team" },
    { href: "/employee", title: "Your tips", line: "Every tip, the moment it lands.", art: "tips" },
    { href: "/customer", title: "Leave a tip", line: "Thank whoever served you.", art: "table" },
    { href: "/confidential", title: "Private payroll", line: "Salaries stay between you.", art: "private", preview: true },
  ],
};

export const SIDES: { id: Side; label: string }[] = [
  { id: "individual", label: "Individual" },
  { id: "business", label: "Business" },
];
