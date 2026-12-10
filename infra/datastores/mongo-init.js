// WP-106 MongoDB initialisation for SkillCheck (DEV).
// Runs once, as the root user, only when the mongo-data volume is empty
// (official image /docker-entrypoint-initdb.d behaviour).
// Field names follow Master Specification §6 and §7.2. MongoDB uses camelCase;
// Qdrant payloads use the snake_case names of §7.2 (owner_id, review_status...).

const DB_NAME = "skillcheck_docs";
const appUser = process.env.MONGO_APP_USERNAME;
const appPassword = process.env.MONGO_APP_PASSWORD;
if (!appUser || !appPassword) {
  throw new Error("MONGO_APP_USERNAME and MONGO_APP_PASSWORD must be set");
}

const docs = db.getSiblingDB(DB_NAME);

// Application identity: readWrite on skillcheck_docs only (least privilege).
docs.createUser({
  user: appUser,
  pwd: appPassword,
  roles: [{ role: "readWrite", db: DB_NAME }],
});

const VISIBILITY = ["private", "global"];
const SOURCE_TYPE = ["internal_guidance", "teacher_upload", "user_upload"];
const REVIEW_STATUS = ["pending", "approved", "rejected"];
const LANGUAGE = ["es", "en"];

const id = { bsonType: "string", minLength: 1 };
const optionalDate = { bsonType: ["date", "null"] };

function createValidated(name, required, properties) {
  docs.createCollection(name, {
    validator: { $jsonSchema: { bsonType: "object", required, properties } },
    validationLevel: "strict",
    validationAction: "error",
  });
}

// Uploaded or curated source documents (extracted text, provenance, ACL).
createValidated(
  "documents",
  ["documentId", "ownerId", "visibility", "sourceType", "reviewStatus", "language", "storageObjectId", "createdAt"],
  {
    documentId: id,
    ownerId: id,
    visibility: { enum: VISIBILITY },
    sourceType: { enum: SOURCE_TYPE },
    reviewStatus: { enum: REVIEW_STATUS },
    language: { enum: LANGUAGE },
    storageObjectId: id,
    title: { bsonType: "string" },
    extractedText: { bsonType: "string" },
    createdAt: { bsonType: "date" },
    expiresAt: optionalDate,
    deletedAt: optionalDate,
  },
);

// Chunk text and metadata; the matching Qdrant point uses chunkId as its ID.
createValidated(
  "chunks",
  ["chunkId", "documentId", "ownerId", "visibility", "reviewStatus", "language", "chunkIndex", "text", "embeddingModelVersion", "createdAt"],
  {
    chunkId: id,
    documentId: id,
    ownerId: id,
    visibility: { enum: VISIBILITY },
    reviewStatus: { enum: REVIEW_STATUS },
    language: { enum: LANGUAGE },
    chunkIndex: { bsonType: "int", minimum: 0 },
    text: { bsonType: "string" },
    embeddingModelVersion: id,
    createdAt: { bsonType: "date" },
    expiresAt: optionalDate,
    deletedAt: optionalDate,
  },
);

// Pipeline record per ingestion run (upload -> extraction -> chunks -> vectors).
createValidated(
  "ingestion_manifests",
  ["manifestId", "documentId", "ownerId", "status", "embeddingModelVersion", "createdAt"],
  {
    manifestId: id,
    documentId: id,
    ownerId: id,
    status: { enum: ["received", "extracted", "chunked", "embedded", "indexed", "failed", "deleted"] },
    embeddingModelVersion: id,
    chunkCount: { bsonType: "int", minimum: 0 },
    errorCode: { bsonType: ["string", "null"] },
    createdAt: { bsonType: "date" },
    updatedAt: optionalDate,
    expiresAt: optionalDate,
    deletedAt: optionalDate,
  },
);

// Versioned prompts/rubrics used by the LLM adapters (immutable audit trail).
createValidated(
  "prompt_versions",
  ["promptId", "version", "purpose", "language", "modelVersion", "template", "createdAt"],
  {
    promptId: id,
    version: { bsonType: "int", minimum: 1 },
    purpose: { enum: ["clarity_evaluation", "coaching", "rag_answer"] },
    language: { enum: LANGUAGE },
    modelVersion: id,
    template: { bsonType: "string", minLength: 1 },
    reviewStatus: { enum: REVIEW_STATUS },
    createdBy: { bsonType: "string" },
    createdAt: { bsonType: "date" },
  },
);

// Indexes. TTL (expireAfterSeconds: 0) deletes a document at its expiresAt
// time; documents with a null or missing expiresAt never expire.
docs.documents.createIndex({ documentId: 1 }, { unique: true, name: "uq_documentId" });
docs.documents.createIndex({ ownerId: 1, reviewStatus: 1 }, { name: "ix_owner_review" });
docs.documents.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: "ttl_expiresAt" });

docs.chunks.createIndex({ chunkId: 1 }, { unique: true, name: "uq_chunkId" });
docs.chunks.createIndex({ documentId: 1, chunkIndex: 1 }, { name: "ix_document_chunk" });
docs.chunks.createIndex({ ownerId: 1, reviewStatus: 1 }, { name: "ix_owner_review" });
docs.chunks.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: "ttl_expiresAt" });

docs.ingestion_manifests.createIndex({ manifestId: 1 }, { unique: true, name: "uq_manifestId" });
docs.ingestion_manifests.createIndex({ documentId: 1 }, { name: "ix_documentId" });
docs.ingestion_manifests.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: "ttl_expiresAt" });

docs.prompt_versions.createIndex({ promptId: 1, version: 1 }, { unique: true, name: "uq_prompt_version" });

print(`skillcheck init: database ${DB_NAME}, app user and 4 validated collections created`);
