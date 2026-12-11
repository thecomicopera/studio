# Overlook Research Automation Specification

## Phase 1: Architectural Design & Data Modeling

### 1.1 Firestore Schema (Scalable)
To support thousands of feeds and articles per user, we move beyond flat arrays:
- `/users/{userId}` (Root)
  - `email`: string
  - `lastDigestGenerated`: timestamp
- `/users/{userId}/subscriptions/{feedId}`
  - `url`: string
  - `name`: string
  - `category`: string
  - `isHighlighted`: boolean
- `/users/{userId}/digests/{digestId}`
  - `generatedAt`: timestamp
  - `storagePath`: string
  - `itemCount`: number

### 1.2 Markdown Structure (AI-Optimized)
The output file follows this structure for optimal token-usage and parsing by Hermes:

```markdown
---
digest_id: "uuid-123"
generated_at: "2023-10-27T00:00:00Z"
user_context: "Research Hub"
categories: ["AI", "Blockchain"]
---

# Overlook Research Bundle: {Date}

## Category: {CategoryName}
### Feed: {FeedTitle}
#### {ArticleTitle}
- **Source:** {URL}
- **Date:** {PubDate}
- **Summary:** {ExtractedSummary}

{CleanedContentBody}

---
```

### 1.3 Scheduling Strategy
- **Frequency:** Daily at 04:00 AM (User's local time or UTC). 
- **Reasoning:** Minimizes execution costs by avoiding real-time polling while ensuring Hermes has fresh "overnight" research ready for the user's morning study session.

---

## Phase 2: Cloud Function Development
The function iterates through users, fetches their subscriptions, and generates the Markdown file.

### Rate-Limiting Logic
- **Concurrency:** Limit to 5 simultaneous feed fetches per function execution.
- **Backoff:** 500ms delay between batch chunks.
- **Timeout:** 10s per individual feed request.

---

## Phase 3: Hermes Integration

### 3.1 Access Management
- **Security:** Use **Firebase Storage Signed URLs** (V4).
- **TTL:** 24 hours.
- **Workflow:** The Cloud Function generates the file, gets a signed URL, and (optionally) sends it to a Hermes webhook or stores it in a predictable Firestore path that Hermes polls.

### 3.2 Integration Handshake (System Prompt)
*Hermes Configuration:*
"You are Hermes, a research synthesis agent. Every 24 hours, access the following endpoint [URL] to retrieve the latest 'Overlook Research Bundle'. Analyze the YAML frontmatter for context and prioritize articles tagged with 'High Signal'. Maintain a persistent memory of core themes across these digests."
