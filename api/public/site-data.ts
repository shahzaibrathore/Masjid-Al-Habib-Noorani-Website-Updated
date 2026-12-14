import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getDatabase } from "../_lib/mongodb.js";

function isRecord(value: unknown): value is Record<string, any> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function pakistanDate(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );

  return `${values.year}-${values.month}-${values.day}`;
}

function sortByOrder<T extends { sortOrder?: number }>(items: T[]): T[] {
  return [...items].sort(
    (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
  );
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  res.setHeader(
    "Cache-Control",
    "public, max-age=60, stale-while-revalidate=300",
  );

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({
      success: false,
      error: "Method not allowed",
    });
  }

  try {
    const db = await getDatabase();

    const getSetting = async (key: string): Promise<unknown> => {
      const doc = await db
        .collection<{ _id: string; value?: unknown }>("portal_settings")
        .findOne(
          { _id: key },
          { projection: { _id: 0, value: 1 } },
        );

      return doc?.value;
    };

    const [
      prayerTimings,
      announcements,
      activities,
      historySections,
      mapSettings,
    ] = await Promise.all([
      getSetting("prayer_timings"),
      getSetting("announcements"),
      getSetting("activities"),
      getSetting("history_sections"),
      getSetting("map_settings"),
    ]);

    const today = pakistanDate();

    const publicAnnouncements = Array.isArray(announcements)
      ? announcements
          .filter(
            (item: unknown) =>
              isRecord(item) &&
              item.active === true &&
              (!item.expiryDate || String(item.expiryDate) >= today),
          )
          .map((item: Record<string, any>) => ({
            id: item.id,
            title: item.title,
            content: item.content,
            expiryDate: item.expiryDate,
            imageUrl: item.imageUrl,
            showImage: item.showImage,
          }))
      : [];

    const publicMapSettings = isRecord(mapSettings)
      ? {
          id: mapSettings.id,
          iframeUrl: mapSettings.iframeUrl,
          address: mapSettings.address,
          details: mapSettings.details,
        }
      : {
          id: "1",
          iframeUrl: "",
          address: "",
          details: "",
        };

    return res.status(200).json({
      success: true,
      publishedAt: new Date().toISOString(),

      prayerTimings: Array.isArray(prayerTimings)
        ? prayerTimings.map((item: unknown) => {
            if (!isRecord(item)) return null;

            return {
              id: item.id,
              prayerName: item.prayerName,
              azaanTime: item.azaanTime,
              prayerTime: item.prayerTime,
              notes: item.notes,
            };
          }).filter(Boolean)
        : [],

      announcements: publicAnnouncements,

      activities: Array.isArray(activities)
        ? sortByOrder(
            activities.filter(isRecord).map((item) => ({
              id: item.id,
              title: item.title,
              timing: item.timing,
              description: item.description,
              sortOrder: item.sortOrder,
            })),
          )
        : [],

      historySections: Array.isArray(historySections)
        ? sortByOrder(
            historySections.filter(isRecord).map((item) => ({
              id: item.id,
              title: item.title,
              content: item.content,
              sortOrder: item.sortOrder,
            })),
          )
        : [],

      mapSettings: publicMapSettings,

      // Retained for compatibility with any existing consumers.
      location: {
        address: publicMapSettings.address,
        details: publicMapSettings.details,
      },
    });
  } catch (error) {
    console.error("[PUBLIC API] Failed to load site data:", error);

    return res.status(500).json({
      success: false,
      error: "Unable to load public site data",
    });
  }
}
