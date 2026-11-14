import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

import {
  getNeonS3Client,
  verifyNeonStorageConnection,
  listBucketObjects,
  uploadObject,
  deleteObject,
  getPresignedDownloadUrl,
} from "../lib/storage/neon-storage"
import { ListBucketsCommand, CreateBucketCommand } from "@aws-sdk/client-s3"

async function main() {
  console.log("=== Neon Object Storage Verification ===")
  console.log("Endpoint:", process.env.AWS_ENDPOINT_URL_S3)
  console.log("Region:", process.env.AWS_REGION)

  const client = getNeonS3Client()
  try {
    const bucketsList = await client.send(new ListBucketsCommand({}))
    console.log("Existing buckets on endpoint:", bucketsList.Buckets?.map(b => b.Name))
  } catch (err: any) {
    console.log("ListBuckets response:", err?.$metadata?.httpStatusCode, err.message)
  }

  // Attempt to create bucket if not found
  try {
    console.log("Attempting to create bucket 'assets'...")
    await client.send(new CreateBucketCommand({ Bucket: "assets" }))
    console.log("Bucket 'assets' created or verified!")
  } catch (err: any) {
    console.log("CreateBucket result:", err?.$metadata?.httpStatusCode, err.message)
  }

  const health = await verifyNeonStorageConnection("assets")
  console.log("Health check result:", health)

  if (health.connected) {
    const testKey = `healthcheck/ping-${Date.now()}.txt`
    console.log("Uploading test object:", testKey)
    await uploadObject({
      key: testKey,
      body: "Neon Object Storage verification successful from Next.js backend!",
      contentType: "text/plain",
    })
    console.log("Object uploaded successfully!")

    const signedUrl = await getPresignedDownloadUrl({ key: testKey, expiresInSeconds: 300 })
    console.log("Generated presigned download URL:", signedUrl.substring(0, 80) + "...")

    const list = await listBucketObjects({ prefix: "healthcheck/" })
    console.log("Objects in bucket under healthcheck/:", list.Contents?.map((c) => c.Key))

    await deleteObject({ key: testKey })
    console.log("Test object deleted successfully!")
    console.log("=== All Object Storage checks passed! ===")
  }
}

main().catch(console.error)

