import { onSchedule } from "firebase-functions/v2/scheduler";
import { onDocumentWritten } from "firebase-functions/v2/firestore";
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
 * This prevents recursive rules evaluations and hitting depth limits.
 */
export const syncAdminClaim = onDocumentWritten("users/{userId}", async (event) => {
  const data = event.data?.after.data();
  const previousData = event.data?.before.data();
  const userId = event.params.userId;

  // Only update if the isAdmin field has actually changed or is newly created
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
 * Scheduled function to generate research bundles for all users daily.
 */
export const generateDailyDigests = onSchedule("0 4 * * *", async (event) => {
  const db = admin.firestore();
  const storage = admin.storage().bucket();
  const usersSnap = await db.collection("users").get();

  for (const userDoc of usersSnap.docs) {
    const userId = userDoc.id;
    try {
      const feedsSnap = await db.collection("users").doc(userId).collection("subscriptions").get();
      if (feedsSnap.empty) continue;

      let markdown = `---\ntype: research_digest\nuserId: ${userId}\ndate: ${new Date().toISOString()}\n---\n\n`;
      markdown += `# Overlook Daily Bundle - ${new Date().toLocaleDateString()}\n\n`;

      // Batching for rate limiting
      const feedDocs = feedsSnap.docs;
      const CHUNK_SIZE = 5;
      
      for (let i = 0; i < feedDocs.length; i += CHUNK_SIZE) {
        const chunk = feedDocs.slice(i, i + CHUNK_SIZE);
        const results = await Promise.all(chunk.map(async (doc) => {
          const feed = doc.data();
          try {
            const parsed = await parser.parseURL(feed.url);
            return { category: feed.category, title: parsed.title, items: parsed.items.slice(0, 5) };
          } catch (e) {
            logger.error(`Failed to fetch ${feed.url}`, e);
            return null;
          }
        }));

        // Format chunk results
        results.filter(r => r !== null).forEach(res => {
          markdown += `## Category: ${res!.category}\n### Feed: ${res!.title}\n\n`;
          res!.items.forEach(item => {
            markdown += `#### ${item.title}\n`;
            markdown += `- **Link:** ${item.link}\n`;
            markdown += `- **Summary:** ${item.contentSnippet?.substring(0, 300) || "No summary available."}...\n\n`;
          });
        });

        // Small delay to respect external servers
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      // Save to Storage
      const fileName = `digests/${userId}/${Date.now()}-research-bundle.md`;
      const file = storage.file(fileName);
      await file.save(markdown, { contentType: 'text/markdown' });

      // Generate Signed URL for Hermes (valid for 24h)
      const [signedUrl] = await file.getSignedUrl({
        version: 'v4',
        action: 'read',
        expires: Date.now() + 24 * 60 * 60 * 1000,
      });

      // Store reference for frontend and Hermes polling
      await db.collection("users").doc(userId).collection("digests").add({
        generatedAt: admin.firestore.FieldValue.serverTimestamp(),
        storagePath: fileName,
        signedUrl: signedUrl
      });

      logger.info(`Digest generated for user ${userId}`);
    } catch (err) {
      logger.error(`Error processing user ${userId}`, err);
    }
  }
});
