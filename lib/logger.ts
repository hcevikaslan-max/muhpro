import prisma from "./prisma";

export type AuditLogModule = "PERSONNEL" | "RECONCILIATION" | "CONTACT" | "VEHICLE" | "USER" | "COMPANY" | "BRANCH" | "MAINTENANCE" | "FUEL" | "CASH_ACCOUNT";
export type AuditLogAction = "CREATE" | "UPDATE" | "DELETE" | "LOGIN" | "LOGOUT";

interface LogParams {
  userId: string;
  companyId?: string | null;
  module: AuditLogModule;
  action: AuditLogAction;
  recordId?: string;
  oldValue?: any;
  newValue?: any;
  description?: string;
  ipAddress?: string;
  userAgent?: string;
}

export async function createLog({
  userId,
  companyId,
  module,
  action,
  recordId,
  oldValue,
  newValue,
  description,
  ipAddress,
  userAgent,
}: LogParams) {
  try {
    // If it's an update, filter out unchanged fields to keep logs clean
    let filteredOldValue = oldValue;
    let filteredNewValue = newValue;

    if (action === "UPDATE" && oldValue && newValue) {
      filteredOldValue = {};
      filteredNewValue = {};
      
      const allKeys = new Set([...Object.keys(oldValue), ...Object.keys(newValue)]);
      
      for (const key of allKeys) {
        // Skip common metadata fields
        if (["updatedAt", "createdAt"].includes(key)) continue;
        
        const oldVal = oldValue[key];
        const newVal = newValue[key];
        
        if (JSON.stringify(oldVal) !== JSON.stringify(newVal)) {
          filteredOldValue[key] = oldVal;
          filteredNewValue[key] = newVal;
        }
      }
      
      // If no changes detected after filtering, don't log unless description is provided
      if (Object.keys(filteredNewValue).length === 0 && !description) {
        return null;
      }
    }

    const log = await prisma.auditLog.create({
      data: {
        userId,
        companyId: companyId || null,
        module,
        action,
        recordId,
        oldValue: filteredOldValue ? JSON.parse(JSON.stringify(filteredOldValue)) : null,
        newValue: filteredNewValue ? JSON.parse(JSON.stringify(filteredNewValue)) : null,
        description,
        ipAddress,
        userAgent,
      },
    });

    return log;
  } catch (error) {
    console.error("Failed to create audit log:", error);
    return null;
  }
}
