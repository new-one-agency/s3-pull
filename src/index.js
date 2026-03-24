require("dotenv").config();

const path = require("path");
const fs = require("fs");
const { downloadBucket } = require("./downloader");

// ── Configuration ───────────────────────────────────────────────────────
// 👇 Customize these with your own S3 bucket names and local folder names
const BUCKETS = [
  {
    name: "ton-trucking-prod-pri-bucket",
    localDir: "priv",
  },
  {
    name: "ton-trucking-prod-pub-bucket",
    localDir: "pub",
  },
];

const DOWNLOADS_ROOT = path.join(__dirname, "..", "downloads");

// ── Main ────────────────────────────────────────────────────────────────
async function main() {
  // Validate credentials
  if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
    console.error(
      "❌  Missing AWS credentials. Copy .env.example → .env and fill it in."
    );
    process.exit(1);
  }

  console.log("⚡  s3-pull — S3 Bucket Downloader");
  console.log("═".repeat(50));

  const start = Date.now();
  let grandTotalFiles = 0;
  let grandTotalBytes = 0;

  for (const bucket of BUCKETS) {
    const destDir = path.join(DOWNLOADS_ROOT, bucket.localDir);
    fs.mkdirSync(destDir, { recursive: true });

    const { downloaded, totalBytes } = await downloadBucket(
      bucket.name,
      destDir
    );

    grandTotalFiles += downloaded;
    grandTotalBytes += totalBytes;
  }

  const elapsed = ((Date.now() - start) / 1000).toFixed(1);
  const totalMB = (grandTotalBytes / (1024 * 1024)).toFixed(2);

  console.log("\n" + "═".repeat(50));
  console.log(
    `✅  Done! ${grandTotalFiles} files (${totalMB} MB) downloaded in ${elapsed}s`
  );
  console.log(`   Output: ${DOWNLOADS_ROOT}`);
}

main().catch((err) => {
  console.error("❌  Fatal error:", err.message);
  process.exit(1);
});
