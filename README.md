# 🧵 Threads Backup - Personal Media Backup Tool

> **Back up your Threads profile. Preserve your posts, images, and videos.**

Threads Backup is a browser-based JavaScript utility designed to back up your own Threads profile. It automatically scans your profile feed, discovers accessible posts and media, and downloads images and videos into organized folders on your computer.

The tool uses browser-based resource detection, automatic feed scrolling, duplicate-file detection, CSV export, and detailed backup reports to make profile backup easier.

## ✨ Features

- **Personal Profile Backup** – Automatically identifies the username of the Threads profile currently open in your browser.
- **Automatic Post Discovery** – Scans your profile feed and collects accessible post IDs, URLs, and text.
- **Image Download** – Detects and downloads accessible images from your posts.
- **Video Download** – Captures accessible video resources through browser network performance monitoring.
- **Automatic Feed Scrolling** – Gradually scrolls through your profile to load additional posts and media.
- **Organized Storage** – Separates downloaded images and videos into dedicated folders.
- **Duplicate Detection** – Skips files that already exist in the selected backup folder.
- **CSV Export** – Exports discovered post information into a structured CSV file.
- **Backup Reports** – Generates a JSON report containing backup statistics and downloaded file details.
- **Error Tracking** – Records unsuccessful downloads for troubleshooting.
- **Simple Interface** – Adds a convenient purple backup button directly to the Threads page.

## 🛠️ Technologies Used

- JavaScript (ES6+)
- Browser DOM API
- Fetch API
- XMLHttpRequest / Performance Resource Timing
- PerformanceObserver API
- File System Access API
- HTML and CSS (dynamically injected interface)

## 💻 Requirements

- Windows, macOS, or Linux desktop computer
- Google Chrome or Microsoft Edge
- Active internet connection
- Access to your own Threads profile
- Browser support for the File System Access API

**Note:** This tool is intended for desktop browsers. Mobile browsers are not supported.

## 🚀 How to Use

### Step 1 – Open Your Threads Profile

1. Open Google Chrome or Microsoft Edge.
2. Visit [Threads](https://www.threads.com/).
3. Log in to your account.
4. Navigate to your own Threads profile.
5. Allow the profile feed to load.

### Step 2 – Open Developer Console

1. Press `F12` to open Developer Tools.
2. Select the **Console** tab.
3. Open the `Threads backup.js` file from this repository.
4. Copy the complete JavaScript code.
5. Paste it into the browser console and execute it.

### Step 3 – Start Your Backup

1. A purple **Download Threads Backup** button will appear on the page.
2. Click the button.
3. Select the destination folder on your computer.
4. The tool automatically identifies your profile username.
5. It begins scanning your feed and downloading accessible images and videos.

### Step 4 – Access Your Backup

Once the process finishes, open the selected destination folder to access your backup.

## 📁 Backup Folder Structure

The tool automatically creates a folder using your Threads username.

```text
Selected Folder/
│
└── username_THREADS_BACKUP/
    │
    ├── Images/
    │   ├── 0001_POSTID.jpg
    │   ├── 0002_POSTID.jpg
    │   └── ...
    │
    ├── Videos/
    │   ├── 0003_POSTID.mp4
    │   ├── 0004_POSTID.mp4
    │   └── ...
    │
    ├── posts.csv
    ├── backup-report.json
    └── failed_downloads.json
```

*The `failed_downloads.json` file is created only when downloads fail. If nothing is detected, a `diagnostic.json` file is generated instead.*

## 📊 Backup Information

| File | Description |
|---|---|
| `Images/` | Downloaded post images |
| `Videos/` | Downloaded video resources |
| `posts.csv` | Post IDs, URLs, text, and media counts |
| `backup-report.json` | Backup statistics and downloaded file information |
| `failed_downloads.json` | Details of unsuccessful downloads |
| `diagnostic.json` | Diagnostic information when no content is detected |

## ⚙️ How It Works

1. Identifies the currently open Threads profile.
2. Detects accessible post links and their associated content.
3. Monitors browser resource activity to discover video resources.
4. Gradually scrolls through the profile feed to load additional content.
5. Collects accessible image and video URLs.
6. Downloads discovered media into separate folders.
7. Skips files that already exist.
8. Generates CSV and JSON reports after the backup.

## ⚠️ Important Notes

- This project is intended for backing up your own Threads profile.
- Only content and media accessible to the browser can be collected.
- Download availability depends on Threads' current website structure, resource URLs, and browser access.
- Some downloads may fail because of expired URLs, network restrictions, or unavailable media.
- A complete backup of every post or media item is not guaranteed.
- Use the latest version of Chrome or Edge for the best compatibility.

## 🔐 Privacy & Responsible Use

This project is intended for personal backup and archival purposes.

- Use it only with your own account and content you are authorized to save.
- Respect Instagram/Threads terms, copyright, and content ownership.
- Never share your account password, session cookies, or private browser data.
- Downloaded files are saved to the folder you select.

## 📜 License

This project is distributed under the license included in this repository. Please review the `LICENSE` file for details.

## 👨‍💻 Author

**Sam Wilson**

GitHub: [@rsamwilson2323-cloud](https://github.com/rsamwilson2323-cloud)

---

⭐ If you find this project useful, consider giving the repository a star!
