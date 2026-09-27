# Administrator Guide: AI Content Generation & Instructions (`plugin-ai-instructions`)

## 1. Overview
The `plugin-ai-instructions` collection is managed by the Payload AI plugin (`@ai-stack/payloadcms`). It allows administrators and super-admins to customize system prompts and generation rules used when generating property titles, descriptions, and summaries inside the Payload CMS admin panel.

---

## 2. How to Use AI Instructions in Payload CMS

### Step 1: Access the Collection
1. Log in to the Payload CMS Admin panel (`/admin`).
2. Navigate to the **AI Instructions** collection in the sidebar menu (restricted to `admin` and `super_admin` roles).

### Step 2: Create or Edit Instructions
1. Click **Create New** or select an existing instruction document.
2. **Key / Scope Identifier:** Assign a unique key corresponding to the collection or field (e.g., `properties.description`, `projects.summary`).
3. **Prompt Text / Instructions:** Write clear guidance for the AI model. For example:
   > *"Generate a professional, luxurious real estate description highlighting Omani architectural features, proximity to beaches or golf courses, and key amenities like central air conditioning and private parking."*
4. **Save & Publish:** Save the document. The central AI model (configured in Site Settings) will automatically apply these instructions when editors click the AI generation button on property or project fields.

---

## 3. Best Practices
- **Conciseness:** Keep prompt instructions focused on tone, formatting, and required domain details (e.g., Oman market standards, currency in OMR).
- **Access Restriction:** Only trusted administrators should modify AI instructions to ensure brand and regulatory compliance across all generated property listings.
