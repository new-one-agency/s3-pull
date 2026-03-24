<div align="center">

# ⚡ s3-pull

**Download entire AWS S3 buckets locally — preserving folder structure, with parallel streams & smart retries.**

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![AWS SDK](https://img.shields.io/badge/AWS%20SDK-v3-FF9900?logo=amazonaws&logoColor=white)](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

Ever needed to **pull an entire S3 bucket** to your local machine?  
`s3-pull` does exactly that — fast, reliably, and with zero hassle.

</div>

## ✨ Features

| Feature | Description |
|---|---|
| 📂 **Structure Preserved** | Recreates the exact S3 key hierarchy locally |
| 🚀 **Parallel Downloads** | 10 concurrent streams by default for maximum speed |
| 🔄 **Smart Retries** | Auto-retries failed downloads 3× with exponential backoff |
| ⏭️ **Resumable** | Re-run safely — skips already downloaded files (size-checked) |
| 📊 **Progress Bar** | Real-time terminal progress with ETA |
| 🪣 **Multi-Bucket** | Download multiple buckets in a single run |
| 🔐 **Secure** | Credentials stored in `.env`, never committed to git |

## 📋 Prerequisites

- **Node.js** 18 or higher
- **AWS credentials** with `s3:ListBucket` and `s3:GetObject` permissions

## 🚀 Quick Start

### 1. Clone the repo

```bash
git clone https://github.com/new-one-agency/s3-pull.git
cd s3-pull
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure credentials

```bash
cp .env.example .env
```

Edit `.env` with your AWS credentials:

```env
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=wJal...
AWS_REGION=us-east-1
```

### 4. Configure your buckets

Open `src/index.js` and update the `BUCKETS` array with your bucket names:

```javascript
const BUCKETS = [
  {
    name: "my-first-bucket",
    localDir: "bucket1",
  },
  {
    name: "my-second-bucket",
    localDir: "bucket2",
  },
];
```

### 5. Run

```bash
npm start
```

That's it! Your files will appear in the `downloads/` directory.

## 📁 Output Structure

```
downloads/
├── bucket1/              ← Mirror of my-first-bucket
│   ├── images/
│   │   ├── logo.png
│   │   └── banner.jpg
│   └── documents/
│       └── report.pdf
└── bucket2/              ← Mirror of my-second-bucket
    ├── assets/
    │   └── style.css
    └── data/
        └── export.json
```

## 🏗️ Project Structure

```
s3-pull/
├── src/
│   ├── index.js          # Entry point — orchestrates bucket downloads
│   ├── s3Client.js       # Configured AWS S3 client
│   └── downloader.js     # Core logic: listing + parallel download engine
├── .env.example          # Credential template
├── .gitignore
├── LICENSE
├── package.json
└── README.md
```

## ⚙️ Configuration

| Environment Variable | Required | Default | Description |
|---|---|---|---|
| `AWS_ACCESS_KEY_ID` | ✅ | — | Your AWS access key |
| `AWS_SECRET_ACCESS_KEY` | ✅ | — | Your AWS secret key |
| `AWS_REGION` | ❌ | `me-south-1` | AWS region of your buckets |

### Tuning Performance

In `src/downloader.js`, you can adjust:

| Parameter | Default | Description |
|---|---|---|
| `concurrency` | `10` | Number of parallel download streams |
| `MAX_RETRIES` | `3` | Retry attempts for failed downloads |

## 🔄 Resumable Downloads

`s3-pull` is **idempotent** — you can run it as many times as you want:

- ✅ Already downloaded files (with matching size) are **skipped** instantly
- ✅ Only missing or incomplete files are downloaded
- ✅ Perfect for interrupted downloads or incremental syncs

```bash
# First run: downloads everything
npm start
# ✅ Done! 1275 files (169 MB) downloaded in 291s

# Second run: skips everything
npm start
# ✅ Done! 1275 files (169 MB) downloaded in 8s   ← only listing, no downloads
```

## 🛠️ How It Works

```
┌─────────────────────────────────────────────────────┐
│                     s3-pull                          │
├─────────────────────────────────────────────────────┤
│                                                     │
│  1. Load .env credentials                           │
│  2. For each bucket:                                │
│     ├── List all objects (paginated)                │
│     ├── Skip already-downloaded files               │
│     ├── Download in parallel batches (10 streams)   │
│     ├── Auto-retry failures (3× with backoff)       │
│     └── Show real-time progress bar                 │
│  3. Print summary                                   │
│                                                     │
└─────────────────────────────────────────────────────┘
```

## 🤝 Contributing

Contributions are welcome! Feel free to:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

**If this helped you, give it a ⭐ on GitHub!**

</div>
