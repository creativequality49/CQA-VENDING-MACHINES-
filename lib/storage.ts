import { GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { MAX_MARKETPLACE_ASSET_BYTES, MARKETPLACE_ASSET_EXTENSIONS, validMarketplaceAssetETag } from "@/lib/cqa-marketplace-assets";

const signedUrlExpiresIn = 60 * 10;

function getR2Client() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error("Missing R2 storage configuration");
  }

  return new S3Client({
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey
    },
    region: "auto"
  });
}

export async function createSignedDownloadUrl(assetKey: string) {
  const bucket = process.env.R2_BUCKET;
  if (!bucket) throw new Error("Missing R2_BUCKET");

  const storage = getR2Client();
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: assetKey
  });
  const url = await getSignedUrl(storage, command, {
    expiresIn: signedUrlExpiresIn
  });

  return {
    url,
    expiresIn: signedUrlExpiresIn,
    expiresAt: new Date(Date.now() + signedUrlExpiresIn * 1000).toISOString()
  };
}

/** Private server-side upload. Never use the public machine-media bucket. */
export async function uploadPrivateMarketplaceAsset(key: string, data: Uint8Array, contentType: string) {
  const bucket = process.env.R2_BUCKET;
  if (!bucket) throw new Error("Missing R2_BUCKET");
  const storage = getR2Client();
  try {
    await storage.send(new PutObjectCommand({
      Bucket: bucket, Key: key, Body: data, ContentType: contentType,
      IfNoneMatch: "*",
      ContentLength: data.byteLength, ContentDisposition: "attachment",
      CacheControl: "private, no-store"
    }));
  } finally {
    storage.destroy();
  }
}

async function readPrivateMarketplaceAsset(key: string, expectedSize: number, expectedType: string) {
  if (!Number.isSafeInteger(expectedSize) || expectedSize < 1 || expectedSize > MAX_MARKETPLACE_ASSET_BYTES ||
      !Object.hasOwn(MARKETPLACE_ASSET_EXTENSIONS, expectedType)) return null;
  const bucket = process.env.R2_BUCKET;
  if (!bucket) throw new Error("Missing private storage configuration");
  const storage = getR2Client();
  try {
    const object = await storage.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    if (object.ContentLength !== expectedSize || object.ContentType?.split(";")[0].trim() !== expectedType) return null;
    return object;
  } catch (error) {
    if (error instanceof Error && (error.name === "NotFound" || error.name === "NoSuchKey")) return null;
    throw error;
  } finally {
    storage.destroy();
  }
}

/** Check the attached object before publishing; never creates a public URL. */
export async function verifyPrivateMarketplaceAsset(key: string, size: number, contentType: string): Promise<boolean> {
  return Boolean(await readPrivateMarketplaceAsset(key, size, contentType));
}

/** Record and recheck the storage identity of the exact object sold at checkout. */
export async function getPrivateMarketplaceAssetVersion(key: string, size: number, contentType: string): Promise<string | null> {
  const object = await readPrivateMarketplaceAsset(key, size, contentType);
  return validMarketplaceAssetETag(object?.ETag) ? object.ETag : null;
}

/** Legacy CQA catalogue objects must exist and contain bytes before payment. */
export async function verifyPrivateCatalogAsset(key: string): Promise<boolean> {
  if (!key || key.startsWith("/") || key.includes("..") || /[\\?#]/.test(key) || /^[a-z]+:\/\//i.test(key)) return false;
  const bucket = process.env.R2_BUCKET;
  if (!bucket) throw new Error("Missing private storage configuration");
  const client = getR2Client();
  try {
    const object = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    return Number.isSafeInteger(object.ContentLength) && (object.ContentLength ?? 0) > 0;
  } finally { client.destroy(); }
}
