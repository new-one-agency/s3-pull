const fs = require("fs");
const path = require("path");
const { pipeline } = require("stream/promises");
const {
  ListObjectsV2Command,
  GetObjectCommand,
} = require("@aws-sdk/client-s3");
const cliProgress = require("cli-progress");
const s3 = require("./s3Client");

// ---------------------------------------------------------------------------
//  List every object in a bucket (handles pagination automatically)
// ---------------------------------------------------------------------------
async function listAllObjects(bucket) {
  const allKeys = [];
  let continuationToken;

  do {
    const command = new ListObjectsV2Command({
      Bucket: bucket,
      ContinuationToken: continuationToken,
    });
    const response = await s3.send(command);

    if (response.Contents) {
      for (const obj of response.Contents) {
        // Skip "folder marker" keys (size 0 keys ending with /)
        if (!obj.Key.endsWith("/")) {
          allKeys.push({ key: obj.Key, size: obj.Size });
        }
      }
    }

    continuationToken = response.IsTruncated
      ? response.NextContinuationToken
      : undefined;
  } while (continuationToken);

  return allKeys;
}

// ---------------------------------------------------------------------------
//  Download a single object to a local file (with retry + skip existing)
// ---------------------------------------------------------------------------
const MAX_RETRIES = 3;

async function downloadObject(bucket, key, destDir, expectedSize) {
  const filePath = path.join(destDir, key);
  const dir = path.dirname(filePath);

  // Skip if file already exists with the correct size
  if (fs.existsSync(filePath)) {
    const stat = fs.statSync(filePath);
    if (expectedSize !== undefined && stat.size === expectedSize) {
      return filePath; // already downloaded
    }
  }

  fs.mkdirSync(dir, { recursive: true });

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const command = new GetObjectCommand({ Bucket: bucket, Key: key });
      const response = await s3.send(command);
      const writeStream = fs.createWriteStream(filePath);
      await pipeline(response.Body, writeStream);
      return filePath;
    } catch (err) {
      if (attempt < MAX_RETRIES) {
        // Exponential backoff: 1s, 2s, 4s …
        await new Promise((r) => setTimeout(r, 1000 * Math.pow(2, attempt - 1)));
      } else {
        throw err; // give up after final attempt
      }
    }
  }
}

// ---------------------------------------------------------------------------
//  Download an entire bucket with concurrency control + progress bar
// ---------------------------------------------------------------------------
async function downloadBucket(bucket, destDir, concurrency = 10) {
  console.log(`\n📦  Listing objects in s3://${bucket} ...`);
  const objects = await listAllObjects(bucket);

  if (objects.length === 0) {
    console.log(`   ⚠  No objects found in ${bucket}.`);
    return { downloaded: 0, totalBytes: 0 };
  }

  const totalBytes = objects.reduce((sum, o) => sum + (o.size || 0), 0);
  const sizeMB = (totalBytes / (1024 * 1024)).toFixed(2);
  console.log(
    `   Found ${objects.length} files (${sizeMB} MB). Downloading → ${destDir}`
  );

  // Progress bar
  const bar = new cliProgress.SingleBar(
    {
      format:
        "   {bar} {percentage}% | {value}/{total} files | ETA: {eta_formatted}",
      hideCursor: true,
    },
    cliProgress.Presets.shades_classic
  );
  bar.start(objects.length, 0);

  // Process downloads in batches of `concurrency`
  let completed = 0;
  let failed = 0;
  const failedKeys = [];
  for (let i = 0; i < objects.length; i += concurrency) {
    const batch = objects.slice(i, i + concurrency);
    await Promise.all(
      batch.map(async (obj) => {
        try {
          await downloadObject(bucket, obj.key, destDir, obj.size);
        } catch (err) {
          failed++;
          failedKeys.push(obj.key);
          bar.stop();
          console.error(`\n   ❌  Failed to download ${obj.key} (after ${MAX_RETRIES} retries): ${err.message}`);
          bar.start(objects.length, completed + failed);
        }
        completed++;
        bar.update(completed);
      })
    );
  }

  bar.stop();

  if (failedKeys.length > 0) {
    console.log(`   ⚠  ${failedKeys.length} file(s) failed after retries.`);
  }

  return { downloaded: completed - failed, failed, totalBytes };
}

module.exports = { downloadBucket };
