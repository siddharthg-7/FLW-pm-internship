import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  DeleteObjectCommand,
  HeadBucketCommand,
} from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"

const DEFAULT_BUCKET = process.env.NEON_STORAGE_BUCKET || "assets"

let s3ClientInstance: S3Client | null = null

export function getNeonS3Client(): S3Client {
  if (!s3ClientInstance) {
    const endpoint = process.env.AWS_ENDPOINT_URL_S3
    const region = process.env.AWS_REGION || "us-east-2"
    const accessKeyId = process.env.AWS_ACCESS_KEY_ID
    const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY

    s3ClientInstance = new S3Client({
      region,
      endpoint,
      forcePathStyle: true, // Required for Neon Object Storage (path-style addressing)
      credentials:
        accessKeyId && secretAccessKey
          ? {
              accessKeyId,
              secretAccessKey,
            }
          : undefined,
    })
  }

  return s3ClientInstance
}

export async function uploadObject(params: {
  key: string
  body: Buffer | Uint8Array | string
  contentType?: string
  bucket?: string
}) {
  const client = getNeonS3Client()
  const bucket = params.bucket || DEFAULT_BUCKET

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: params.key,
    Body: params.body,
    ContentType: params.contentType || "application/octet-stream",
  })

  return await client.send(command)
}

export async function getPresignedDownloadUrl(params: {
  key: string
  bucket?: string
  expiresInSeconds?: number
}): Promise<string> {
  const client = getNeonS3Client()
  const bucket = params.bucket || DEFAULT_BUCKET

  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: params.key,
  })

  return await getSignedUrl(client, command, {
    expiresIn: params.expiresInSeconds || 3600,
  })
}

export async function listBucketObjects(params?: {
  prefix?: string
  bucket?: string
  maxKeys?: number
}) {
  const client = getNeonS3Client()
  const bucket = params?.bucket || DEFAULT_BUCKET

  const command = new ListObjectsV2Command({
    Bucket: bucket,
    Prefix: params?.prefix,
    MaxKeys: params?.maxKeys || 50,
  })

  return await client.send(command)
}

export async function deleteObject(params: {
  key: string
  bucket?: string
}) {
  const client = getNeonS3Client()
  const bucket = params.bucket || DEFAULT_BUCKET

  const command = new DeleteObjectCommand({
    Bucket: bucket,
    Key: params.key,
  })

  return await client.send(command)
}

export async function verifyNeonStorageConnection(bucketName = DEFAULT_BUCKET): Promise<{
  connected: boolean
  bucket: string
  error?: string
}> {
  try {
    const client = getNeonS3Client()
    await client.send(new HeadBucketCommand({ Bucket: bucketName }))
    return { connected: true, bucket: bucketName }
  } catch (err: unknown) {
    console.error("HeadBucket error detail:", err)
    const message = err instanceof Error ? err.message : String(err)
    return { connected: false, bucket: bucketName, error: message }
  }
}
