import type { VercelRequest, VercelResponse } from "@vercel/node";
import { randomUUID } from "node:crypto";
import { getDatabase } from "../_lib/mongodb.js";
import { getAuthenticatedAdmin } from "../_lib/auth.js";
import { withMongoTransaction } from "../_lib/transactions.js";
import { writeAuditLog } from "../_lib/audit.js";

type MemberRecord = {
  _id: string;
  id: string;
  fundId: string;
  name: string;
  phone: string;
  requiredAmount: number;
  remainingPrevious: number;
  paidPrevious: number;
  paidPreviousDate?: string;
  sortOrder: number;
};

type MemberInput = {
  fundId: string;
  name: string;
  phone: string;
  requiredAmount: number;
  remainingPrevious: number;
  paidPrevious: number;
  paidPreviousDate: string;
};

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

function validateMemberInput(body: Record<string, unknown>): MemberInput | null {
  const fundId = body.fundId;
  const name = body.name;
  const phone = body.phone;
  const requiredAmount = body.requiredAmount;
  const remainingPrevious = body.remainingPrevious;
  const paidPrevious = body.paidPrevious;
  const paidPreviousDate = body.paidPreviousDate ?? "";

  if (
    typeof fundId !== "string" ||
    !/^[a-zA-Z0-9_-]{1,100}$/.test(fundId) ||
    typeof name !== "string" ||
    name.trim().length < 1 ||
    name.trim().length > 150 ||
    typeof phone !== "string" ||
    phone.trim().length < 3 ||
    phone.trim().length > 40 ||
    typeof requiredAmount !== "number" ||
    !Number.isFinite(requiredAmount) ||
    requiredAmount < 0 ||
    typeof remainingPrevious !== "number" ||
    !Number.isFinite(remainingPrevious) ||
    remainingPrevious < 0 ||
    typeof paidPrevious !== "number" ||
    !Number.isFinite(paidPrevious) ||
    paidPrevious < 0 ||
    typeof paidPreviousDate !== "string" ||
    paidPreviousDate.length > 100
  ) {
    return null;
  }

  return {
    fundId,
    name: name.trim(),
    phone: phone.trim(),
    requiredAmount,
    remainingPrevious,
    paidPrevious,
    paidPreviousDate,
  };
}

async function fundExists(
  db: Awaited<ReturnType<typeof getDatabase>>,
  fundId: string,
  session?: import("mongodb").ClientSession,
): Promise<boolean> {
  const fund = await db.collection("funds").findOne(
    { id: fundId },
    { session },
  );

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

    const members = db.collection<MemberRecord>("members");

    // GET: Return members in their saved fund order.
    if (req.method === "GET") {
      const result = await members
        .find({})
        .sort({ fundId: 1, sortOrder: 1, id: 1 })
        .toArray();

      return res.status(200).json({
        success: true,
        members: result,
      });
    }

    if (!isRecord(req.body)) {
      return res.status(400).json({
        success: false,
        error: "Invalid request body.",
      });
    }

    // POST: Create a member at the requested position or append.
    if (req.method === "POST") {
      const input = validateMemberInput(req.body);
      const targetSNo = req.body.targetSNo;

      if (
        !input ||
        (targetSNo !== undefined &&
          targetSNo !== "" &&
          (!Number.isSafeInteger(targetSNo) || (targetSNo as number) < 1))
      ) {
        return res.status(400).json({
          success: false,
          error: "Invalid member details or position.",
        });
      }

      if (!(await fundExists(db, input.fundId))) {
        return res.status(400).json({
          success: false,
          error: "Selected fund does not exist.",
        });
      }

      const newId = `m-${randomUUID()}`;

      const created = await withMongoTransaction(async (txDb, session) => {
        const collection = txDb.collection<MemberRecord>("members");

        const lastMember = await collection.find(
          { fundId: input.fundId },
          { session, projection: { sortOrder: 1 } },
        ).sort({ sortOrder: -1 }).limit(1).next();

        const count = await collection.countDocuments(
          { fundId: input.fundId },
          { session },
        );

        const requestedPosition =
          typeof targetSNo === "number" && targetSNo <= count
            ? targetSNo
            : count + 1;

        await collection.updateMany(
          {
            fundId: input.fundId,
            sortOrder: { $gte: requestedPosition },
          },
          { $inc: { sortOrder: 1 } },
          { session },
        );

        const record: MemberRecord = {
          _id: newId,
          id: newId,
          ...input,
          sortOrder: requestedPosition,
        };

        await collection.insertOne(record, { session });

        await writeAuditLog(db, session, req, admin, {
          action: "ADD",
          module: "Fund Members",
          recordId: newId,
          newValue: record,
        });

        return record;
      });

      return res.status(201).json({
        success: true,
        member: created,
      });
    }

    // PUT: Update a member. Moving funds appends to the new fund.
    if (req.method === "PUT") {
      const id = req.body.id;
      const input = validateMemberInput(req.body);

      if (
        typeof id !== "string" ||
        id.length < 1 ||
        id.length > 200 ||
        !input
      ) {
        return res.status(400).json({
          success: false,
          error: "Invalid member details.",
        });
      }

      if (!(await fundExists(db, input.fundId))) {
        return res.status(400).json({
          success: false,
          error: "Selected fund does not exist.",
        });
      }

      const updated = await withMongoTransaction(async (txDb, session) => {
        const collection = txDb.collection<MemberRecord>("members");
        const oldMember = await collection.findOne({ id }, { session });

        if (!oldMember) {
          return null;
        }

        let newSortOrder = oldMember.sortOrder;

        if (oldMember.fundId !== input.fundId) {
          await collection.updateMany(
            {
              fundId: oldMember.fundId,
              sortOrder: { $gt: oldMember.sortOrder },
            },
            { $inc: { sortOrder: -1 } },
            { session },
          );

          const lastMember = await collection.find(
            { fundId: input.fundId },
            { session, projection: { sortOrder: 1 } },
          ).sort({ sortOrder: -1 }).limit(1).next();

          newSortOrder = (lastMember?.sortOrder ?? 0) + 1;
        }

        const newMember: MemberRecord = {
          ...oldMember,
          ...input,
          sortOrder: newSortOrder,
        };

        await collection.replaceOne(
          { id },
          newMember,
          { session },
        );

        await writeAuditLog(db, session, req, admin, {
          action: "EDIT",
          module: "Fund Members",
          recordId: id,
          oldValue: oldMember,
          newValue: newMember,
        });

        return newMember;
      });

      if (!updated) {
        return res.status(404).json({
          success: false,
          error: "Member not found.",
        });
      }

      return res.status(200).json({
        success: true,
        member: updated,
      });
    }

    // DELETE: Remove member, related transactions and update ordering atomically.
    if (req.method === "DELETE") {
      const id = req.body.id;

      if (typeof id !== "string" || id.length < 1 || id.length > 200) {
        return res.status(400).json({
          success: false,
          error: "Invalid member ID.",
        });
      }

      const deleted = await withMongoTransaction(async (txDb, session) => {
        const collection = txDb.collection<MemberRecord>("members");
        const oldMember = await collection.findOne({ id }, { session });

        if (!oldMember) {
          return null;
        }

        const relatedTransactions = await txDb
          .collection("transactions")
          .find({ memberId: id }, { session })
          .toArray();

        await txDb.collection("transactions").deleteMany(
          { memberId: id },
          { session },
        );

        await collection.deleteOne({ id }, { session });

        await collection.updateMany(
          {
            fundId: oldMember.fundId,
            sortOrder: { $gt: oldMember.sortOrder },
          },
          { $inc: { sortOrder: -1 } },
          { session },
        );

        await writeAuditLog(db, session, req, admin, {
          action: "DELETE",
          module: "Fund Members",
          recordId: id,
          oldValue: {
            member: oldMember,
            relatedTransactions,
          },
        });

        return {
          memberId: id,
          deletedTransactions: relatedTransactions.length,
        };
      });

      if (!deleted) {
        return res.status(404).json({
          success: false,
          error: "Member not found.",
        });
      }

      return res.status(200).json({
        success: true,
        deleted,
      });
    }
  } catch (error) {
    console.error("[ADMIN MEMBERS API] Request failed:", error);

    return res.status(500).json({
      success: false,
      error: "Unable to process member request.",
    });
  }
}
