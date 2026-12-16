/**
 * The ways into clan, on two sides of one switch. Individuals send, see what they've received, tip, or pay
 * privately; a business runs its team's tips, its people see their earnings, its customers tip, and payroll can
 * stay private. One list feeds the chooser, so the two sides can't drift apart.
 */
export type Side = "individual" | "business";
export type WayIcon = "send" | "money" | "tip" | "private" | "team";

export type Way = { href: string; title: string; line: string; icon: WayIcon };

export const WAYS: Record<Side, Way[]> = {
  individual: [
    { href: "/send", title: "Send", line: "Pay a group, to the exact cent.", icon: "send" },
    { href: "/money", title: "My money", line: "Everything you've received.", icon: "money" },
    { href: "/tip", title: "Tip", line: "Scan a code. See who it reaches.", icon: "tip" },
    { href: "/confidential", title: "Pay privately", line: "Amounts only they can see.", icon: "private" },
  ],
  business: [
    { href: "/merchant", title: "Your team", line: "Set the split once. That's it.", icon: "team" },
    { href: "/employee", title: "Your tips", line: "Every tip, the moment it lands.", icon: "money" },
    { href: "/customer", title: "Leave a tip", line: "Thank whoever served you.", icon: "tip" },
    { href: "/confidential", title: "Private payroll", line: "Salaries stay between you.", icon: "private" },
  ],
};

export const SIDES: { id: Side; label: string }[] = [
  { id: "individual", label: "Individual" },
  { id: "business", label: "Business" },
];
