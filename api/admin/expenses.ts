import type { VercelRequest, VercelResponse } from "@vercel/node";
import { randomUUID } from "node:crypto";
import { getDatabase } from "../_lib/mongodb.js";
import { getAuthenticatedAdmin } from "../_lib/auth.js";
import { withMongoTransaction } from "../_lib/transactions.js";
import { writeAuditLog } from "../_lib/audit.js";

type ExpenseRecord = {
  _id: string;
  id: string;
  fundId: string;
  name: string;
  amount: number;
  date: string;
  details: string;
  monthKey: string;
};

type ExpenseInput = Omit<ExpenseRecord, "_id" | "id">;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSameOrigin(req: VercelRequest): boolean {
  const origin = req.headers.origin;

  if (!origin) return false;

  try {
    const originHost = new URL(origin).host.toLowerCase();
    const requestHosts = [
      req.headers.host,
      req.headers["x-forwarded-host"],
    ]
      .flatMap((value) => Array.isArray(value) ? value : [value])
      .filter((value): value is string => Boolean(value))
      .map((value) => value.toLowerCase());

    return requestHosts.includes(originHost);
  } catch {
    return false;
  }
}

function validateExpenseInput(
  body: Record<string, unknown>,
): ExpenseInput | null {
  const { fundId, name, amount } = body;
  const date = body.date ?? "";
  const details = body.details ?? "";
  const monthKey = body.monthKey ?? "";

  if (
    typeof fundId !== "string" ||
    !/^[a-zA-Z0-9_-]{1,100}$/.test(fundId) ||
    typeof name !== "string" ||
    name.trim().length < 1 ||
    name.trim().length > 200 ||
    typeof amount !== "number" ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    typeof date !== "string" ||
    date.length > 100 ||
    typeof details !== "string" ||
    details.length > 5000 ||
    typeof monthKey !== "string" ||
    monthKey.length > 100
  ) {
    return null;
  }

  return {
    fundId,
    name: name.trim(),
    amount,
    date,
    details: details.trim(),
    monthKey,
  };
}

function validateExpenseRestore(
  value: unknown,
): Array<{ id: string; input: ExpenseInput }> | null {
  if (!Array.isArray(value)) return null;

  const seenIds = new Set<string>();
  const result: Array<{ id: string; input: ExpenseInput }> = [];

  for (const item of value) {
    if (!isRecord(item)) return null;

    const id = item.id;
    const input = validateExpenseInput(item);

    if (
      typeof id !== "string" ||
      id.length < 1 ||
      id.length > 200 ||
      id.trim() !== id ||
      !input ||
      seenIds.has(id)
    ) {
      return null;
    }

    seenIds.add(id);
    result.push({ id, input });
  }

  return result;
}
async function fundExists(
  db: Awaited<ReturnType<typeof getDatabase>>,
  fundId: string,
): Promise<boolean> {
  const fund = await db.collection("funds").findOne({ id: fundId });
  return Boolean(fund);
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  res.setHeader("Cache-Control", "no-store");

  const allowedMethods = ["GET", "POST", "PUT", "DELETE"];

  if (!allowedMethods.includes(req.method || "")) {
    res.setHeader("Allow", allowedMethods.join(", "));
    return res.status(405).json({
      success: false,
      error: "Method not allowed.",
    });
  }

  if (req.method !== "GET" && !isSameOrigin(req)) {
    return res.status(403).json({
      success: false,
      error: "Request not allowed.",
    });
  }

  try {
    const db = await getDatabase();
    const admin = await getAuthenticatedAdmin(req, db);

    if (!admin || admin.role !== "admin") {
      return res.status(401).json({
        success: false,
        error: "Admin authentication required.",
      });
    }

    const expenses = db.collection<ExpenseRecord>("expenses");

    if (req.method === "GET") {
      const result = await expenses.find({}).sort({ date: -1, id: 1 }).toArray();

      return res.status(200).json({
        success: true,
        expenses: result,
      });
    }

    if (!isRecord(req.body)) {
      return res.status(400).json({
        success: false,
        error: "Invalid request body.",
      });
    }

    if (req.method === "POST") {
      const input = validateExpenseInput(req.body);

      if (!input) {
        return res.status(400).json({
          success: false,
          error: "Invalid expense details.",
        });
      }

      if (!(await fundExists(db, input.fundId))) {
        return res.status(400).json({
          success: false,
          error: "Selected fund does not exist.",
        });
      }

      const newId = `exp-${randomUUID()}`;

      const created = await withMongoTransaction(async (txDb, session) => {
        const record: ExpenseRecord = {
          _id: newId,
          id: newId,
          ...input,
        };

        await txDb.collection<ExpenseRecord>("expenses").insertOne(
          record,
          { session },
        );

        await writeAuditLog(db, session, req, admin, {
          action: "ADD",
          module: "Expenses",
          recordId: newId,
          newValue: record,
        });

        return record;
      });

      return res.status(201).json({
        success: true,
        expense: created,
      });
    }

    if (req.method === "PUT" && req.body.action === "restore") {
      const restorePayloadBytes = Buffer.byteLength(
        JSON.stringify(req.body),
        "utf8",
      );

      if (restorePayloadBytes > 1024 * 1024) {
        return res.status(413).json({
          success: false,
          error: "Restore payload exceeds the 1 MB limit.",
        });
      }

      if (!Array.isArray(req.body.expenses)) {
        return res.status(400).json({
          success: false,
          error: "Restore expenses must be an array.",
        });
      }

      if (req.body.expenses.length > 1000) {
        return res.status(413).json({
          success: false,
          error: "Restore is limited to 1000 expenses per request.",
        });
      }

      const validated = validateExpenseRestore(req.body.expenses);

      if (!validated) {
        return res.status(400).json({
          success: false,
          error: "Backup contains invalid or duplicate expense records.",
        });
      }

      const fundIds = [...new Set(validated.map(({ input }) => input.fundId))];

      const fundChecks = await Promise.all(
        fundIds.map(async (fundId) => ({
          fundId,
          exists: await fundExists(db, fundId),
        })),
      );

      if (fundChecks.some(({ exists }) => !exists)) {
        return res.status(400).json({
          success: false,
          error: "Backup references a fund that does not exist.",
        });
      }

      const restoredRecords: ExpenseRecord[] = validated.map(({ id, input }) => ({
        _id: id,
        id,
        ...input,
      }));

      const restoreResult = await withMongoTransaction(async (txDb, session) => {
        const collection = txDb.collection<ExpenseRecord>("expenses");

        const transactionFundChecks = await Promise.all(
          fundIds.map(async (fundId) => {
            const fund = await txDb.collection("funds").findOne(
              { id: fundId },
              { session },
            );

            return Boolean(fund);
          }),
        );

        if (transactionFundChecks.some((exists) => !exists)) {
          throw new Error("A referenced fund no longer exists.");
        }

        const previousCount = await collection.countDocuments({}, { session });

        await collection.deleteMany({}, { session });

        if (restoredRecords.length > 0) {
          await collection.insertMany(restoredRecords, { session });
        }

        await writeAuditLog(txDb, session, req, admin, {
          action: "BACKUP_RESTORE",
          module: "Expenses",
          recordId: "expenses",
          oldValue: { count: previousCount },
          newValue: { count: restoredRecords.length },
        });

        return {
          previousCount,
          restoredCount: restoredRecords.length,
        };
      });

      return res.status(200).json({
        success: true,
        restored: restoreResult,
      });
    }
    const id = req.body.id;

    if (
      typeof id !== "string" ||
      id.length < 1 ||
      id.length > 200
    ) {
      return res.status(400).json({
        success: false,
        error: "Invalid expense ID.",
      });
    }

    if (req.method === "PUT") {
      const input = validateExpenseInput(req.body);

      if (!input) {
        return res.status(400).json({
          success: false,
          error: "Invalid expense details.",
        });
      }

      if (!(await fundExists(db, input.fundId))) {
        return res.status(400).json({
          success: false,
          error: "Selected fund does not exist.",
        });
      }

      const updated = await withMongoTransaction(async (txDb, session) => {
        const collection = txDb.collection<ExpenseRecord>("expenses");
        const oldExpense = await collection.findOne({ id }, { session });

        if (!oldExpense) return null;

        const newExpense: ExpenseRecord = {
          ...oldExpense,
          ...input,
        };

        await collection.replaceOne({ id }, newExpense, { session });

        await writeAuditLog(db, session, req, admin, {
          action: "EDIT",
          module: "Expenses",
          recordId: id,
          oldValue: oldExpense,
          newValue: newExpense,
        });

        return newExpense;
      });

      if (!updated) {
        return res.status(404).json({
          success: false,
          error: "Expense not found.",
        });
      }

      return res.status(200).json({
        success: true,
        expense: updated,
      });
    }

    if (req.method === "DELETE") {
      const deleted = await withMongoTransaction(async (txDb, session) => {
        const collection = txDb.collection<ExpenseRecord>("expenses");
        const oldExpense = await collection.findOne({ id }, { session });

        if (!oldExpense) return null;

        await collection.deleteOne({ id }, { session });

        await writeAuditLog(db, session, req, admin, {
          action: "DELETE",
          module: "Expenses",
          recordId: id,
          oldValue: oldExpense,
        });

        return oldExpense;
      });

      if (!deleted) {
        return res.status(404).json({
          success: false,
          error: "Expense not found.",
        });
      }

      return res.status(200).json({
        success: true,
        deleted: { id },
      });
    }
  } catch (error) {
    console.error("[ADMIN EXPENSES API] Request failed:", error);

    return res.status(500).json({
      success: false,
      error: "Unable to process expense request.",
    });
  }
}
