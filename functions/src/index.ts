import { onSchedule } from "firebase-functions/v2/scheduler";
import { onDocumentWritten } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { logger } from "firebase-functions";
import * as admin from "firebase-admin";
import Parser from "rss-parser";

admin.initializeApp();

const parser = new Parser({
  timeout: 10000,
  headers: { 'User-Agent': 'Overlook-Research-Bot/1.0' }
});

/**
 * Syncs the 'isAdmin' Firestore field to Firebase Auth Custom Claims.
 */
export const syncAdminClaim = onDocumentWritten("users/{userId}", async (event) => {
  const data = event.data?.after.data();
  const previousData = event.data?.before.data();
  const userId = event.params.userId;

  if (data?.isAdmin !== previousData?.isAdmin) {
    try {
      await admin.auth().setCustomUserClaims(userId, { isAdmin: !!data?.isAdmin });
      logger.info(`Synced isAdmin claim for user ${userId}: ${!!data?.isAdmin}`);
    } catch (error) {
      logger.error(`Error syncing admin claim for ${userId}`, error);
    }
  }
});

/**
 * Core logic to generate a digest for a single user.
 */
async function generateUserDigestInternal(userId: string) {
  const db = admin.firestore();
  
  // Try to get the bucket. If default fails, try to use project ID format.
  let storage;
  try {
      storage = admin.storage().bucket();
  } catch (e) {
      const projectId = process.env.GCLOUD_PROJECT || admin.instanceId().app.options.projectId;
      storage = admin.storage().bucket(`${projectId}.firebasestorage.app`);
  }

  // 1. Get feeds from both subcollection (new spec) and user doc (current app reality)
  const subcollectionFeeds = await db.collection("users").doc(userId).collection("subscriptions").get();
  const userDoc = await db.collection("users").doc(userId).get();
  const userData = userDoc.data();
  const arrayFeeds = userData?.feeds || [];

  const allFeeds = [
    ...subcollectionFeeds.docs.map(d => d.data()),
    ...arrayFeeds
  ];

  if (allFeeds.length === 0) {
    logger.info(`No feeds found for user ${userId}`);
    throw new Error("You have no active subscriptions to bundle. Please add some feeds first.");
  }

  // Deduplicate by URL
  const uniqueFeeds = Array.from(new Map(allFeeds.map(f => [f.url, f])).values());

  let markdown = `---\ntype: research_digest\nuserId: ${userId}\ngeneratedAt: ${new Date().toISOString()}\n---\n\n`;
  markdown += `# Overlook Research Bundle - ${new Date().toLocaleDateString()}\n\n`;

  const CHUNK_SIZE = 5;
  let itemsProcessed = 0;

  for (let i = 0; i < uniqueFeeds.length; i += CHUNK_SIZE) {
    const chunk = uniqueFeeds.slice(i, i + CHUNK_SIZE);
    const results = await Promise.all(chunk.map(async (feed: any) => {
      try {
        const parsed = await parser.parseURL(feed.url);
        const items = (parsed.items || []).slice(0, 5);
        itemsProcessed += items.length;
        return { 
          category: feed.category || "Uncategorized", 
          title: parsed.title || feed.title || feed.url, 
          items: items 
        };
      } catch (e) {
        logger.error(`Failed to fetch ${feed.url}`, e);
        return null;
      }
    }));

    results.filter(r => r !== null).forEach(res => {
      markdown += `## Category: ${res!.category}\n### Feed: ${res!.title}\n\n`;
      res!.items.forEach((item: any) => {
        markdown += `#### ${item.title}\n`;
        markdown += `- **Link:** ${item.link}\n`;
        markdown += `- **Summary:** ${item.contentSnippet?.substring(0, 300) || "No summary available."}...\n\n`;
      });
    });

    if (i + CHUNK_SIZE < uniqueFeeds.length) {
        await new Promise(resolve => setTimeout(resolve, 500));
    }
  }

  const fileName = `digests/${userId}/${Date.now()}-research-bundle.md`;
  const file = storage.file(fileName);
  
  try {
      await file.save(markdown, { contentType: 'text/markdown' });
  } catch (e: any) {
      logger.error("Failed to save to Storage", e);
      throw new Error(`Cloud Storage error: ${e.message}`);
  }

  // Attempt to generate a signed URL. 
  // NOTE: This will fail if the IAM Service Account Credentials API is disabled.
  let signedUrl = "";
  try {
      const [url] = await file.getSignedUrl({
        version: 'v4',
        action: 'read',
        expires: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
      });
      signedUrl = url;
  } catch (e: any) {
      logger.warn("Signed URL generation failed. Falling back to public URL or empty link.", e);
      // Fallback: If signed URL fails, we store the path and try to handle it in the UI or use public bucket if configured.
      // For now, we continue so the record is still created in Firestore.
      signedUrl = `https://storage.googleapis.com/${storage.name}/${fileName}`;
  }

  const digestData = {
    generatedAt: admin.firestore.FieldValue.serverTimestamp(),
    storagePath: fileName,
    signedUrl: signedUrl,
    itemCount: uniqueFeeds.length,
    articlesIncluded: itemsProcessed
  };

  await db.collection("users").doc(userId).collection("digests").add(digestData);

  return fileName;
}

/**
 * Scheduled function to generate research bundles for all users daily.
 */
export const generateDailyDigests = onSchedule("0 4 * * *", async (event) => {
  const db = admin.firestore();
  const usersSnap = await db.collection("users").get();

  for (const userDoc of usersSnap.docs) {
    try {
      await generateUserDigestInternal(userDoc.id);
    } catch (err) {
      logger.error(`Error processing user ${userDoc.id}`, err);
    }
  }
});

/**
 * On-demand digest generation for testing and priority research.
 */
export const triggerManualDigest = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Must be signed in to trigger a digest.');
  }

  const userId = request.auth.uid;
  try {
    const result = await generateUserDigestInternal(userId);
    return { success: true, path: result };
  } catch (err: any) {
    logger.error(`Manual digest failed for ${userId}`, err);
    // Return the actual error message to the user for debugging
    throw new HttpsError('internal', err.message || 'Digest generation failed.');
  }
});
