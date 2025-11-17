import { WorkspacePlan } from "@prisma/client";

export type PlanLimits = {
  maxPresets: number;
  maxRowsPerRun: number;
  dailyRowsLimit: number;
};

export const PLAN_LIMITS: Record<WorkspacePlan, PlanLimits> = {
  FREE: {
    maxPresets: 5,
    maxRowsPerRun: 100_000,
    dailyRowsLimit: 500_000,
  },
  PRO: {
    maxPresets: 50,
    maxRowsPerRun: 1_000_000,
    dailyRowsLimit: 5_000_000,
  },
  ENTERPRISE: {
    maxPresets: 500,
    maxRowsPerRun: 5_000_000,
    dailyRowsLimit: 25_000_000,
  },
};

export const getPlanLimits = (plan: WorkspacePlan): PlanLimits => PLAN_LIMITS[plan];

