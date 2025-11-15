interface Member {
  id: string;
  phone: string;
  last_deposit_date: Date | null;
  last_deposit_amount: number | null;
  status: "new" | "active" | "churn_risk" | "inactive";
  badge: "vip" | "premium" | "reguler" | "berisiko";
  total_deposit_last_month: number;
}

/**
 * Classifies member status based on last deposit date
 * Rules:
 * - new: No deposit history
 * - active: Last deposit < 7 days ago
 * - churn_risk: Last deposit 7-90 days ago
 * - inactive: Last deposit > 90 days ago
 */
export const classifyMemberStatus = (
  lastDepositDate: Date | null
): Member["status"] => {
  if (!lastDepositDate) return "new";

  const today = new Date();
  const lastDep = new Date(lastDepositDate);
  const diffDays = Math.ceil(
    (today.getTime() - lastDep.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays < 7) return "active";
  if (diffDays <= 90) return "churn_risk";
  return "inactive";
};

/**
 * Classifies member badge (placeholder logic for now)
 * This will be enhanced with specific business rules later
 */
export const classifyMemberBadge = (
  totalDepositLastMonth: number,
  _lastDepositAmount: number | null,
  status: Member["status"]
): Member["badge"] => {
  // Placeholder logic - to be enhanced with specific business rules
  if (totalDepositLastMonth >= 10000000) return "vip";
  if (totalDepositLastMonth >= 5000000) return "premium";
  if (status === "active" || status === "churn_risk") return "reguler";
  return "berisiko";
};

/**
 * Full member classification (stub for future enhancement)
 */
export const classifyMember = (
  member: Member
): { status: Member["status"]; badge: Member["badge"] } => {
  const status = classifyMemberStatus(member.last_deposit_date);
  const badge = classifyMemberBadge(
    member.total_deposit_last_month,
    member.last_deposit_amount,
    status
  );

  return { status, badge };
};

/**
 * Mask phone number for privacy
 * Example: 6281234567890 -> 628123-XXXX-7890
 */
export const maskPhoneNumber = (phone: string): string => {
  if (phone.length < 10) return phone;

  const prefix = phone.substring(0, 6);
  const suffix = phone.substring(phone.length - 4);

  return `${prefix}-XXXX-${suffix}`;
};
