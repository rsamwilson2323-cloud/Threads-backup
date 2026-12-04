(async () => {
  "use strict";

  // ==========================================
  // THREADS BACKUP 
  // Images + Videos (network-captured)
  // ==========================================

  if (!/threads\.(com|net)$/i.test(location.hostname)) {
    alert("Open a Threads profile first.");
    return;
  }
  if (!window.showDirectoryPicker) {
    alert("Use desktop Chrome or Edge.");
    return;
  }

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const log = (...a) => console.log("[THREADS BACKUP]", ...a);

  const safe = v =>
    String(v || "untitled")
      .replace(/[\u0000-\u001f<>:"/\\|?*]/g, "_")
      .trim()
      .replace(/[. ]+$/, "")
      .slice(0, 100) || "untitled";

  // Reset state on every injection
  const state = {
    posts: new Map(),   // postId -> {id,url,text,media:Set}
    images: new Map(),  // key -> item
    videos: new Map()   // pathname key -> item
  };
  window.__threadsBackupV3 = state;

  let saved = 0, skipped = 0, failed = 0, firstError = "";
  const errors = [], downloaded = [];

  document.getElementById("threads-backup-button")?.remove();
  const btn = document.createElement("button");
  btn.id = "threads-backup-button";
  btn.textContent = "Download Threads Backup";
  Object.assign(btn.style, {
    position: "fixed", top: "20px", right: "20px", zIndex: "999999",
    padding: "15px 22px", background: "#7c3aed", color: "#fff",
    border: "0", borderRadius: "10px", fontSize: "15px",
    fontWeight: "bold", cursor: "pointer", boxShadow: "0 5px 20px #0005"
  });
  document.body.appendChild(btn);

  // ---------- helpers ----------
  const getUsername = () => {
    const m = location.pathname.match(/\/@([^/]+)/);
    return m ? decodeURIComponent(m[1]) : "Threads_Profile";
  };

  const postLinks = () =>
    [...document.querySelectorAll('a[href*="/post/"]')].filter(a => {
      try {
        const h = new URL(a.href).hostname;
        return h.endsWith("threads.com") || h.endsWith("threads.net");
      } catch { return false; }
    });

  const getPostId = url => {
    const m = url.match(/\/post\/([^/?#]+)/i);
    return m ? m[1] : url;
  };

  function findPostContainer(anchor) {
    let el = anchor;
    for (let i = 0; i < 9 && el; i++) {
      if (el.matches?.("article, [role='article']") ||
          el.getAttribute?.("data-pressable-container") !== null) return el;
      el = el.parentElement;
    }
    el = anchor;
    for (let i = 0; i < 7 && el?.parentElement; i++) {
      el = el.parentElement;
      if ((el.innerText || "").trim().length > 10 &&
          el.querySelectorAll("img, video").length > 0) return el;
    }
    return anchor.parentElement || anchor;
  }

  function ensurePost(anchor) {
    const url = anchor.href;
    const id = getPostId(url);
    let post = state.posts.get(id);
    const container = findPostContainer(anchor);
    if (!post) {
      post = { id, url, text: (container.innerText || "").slice(0, 4000), media: new Set() };
      state.posts.set(id, post);
    }
    return { post, container };
  }

  // ---------- VIDEO: network capture ----------
  function decodeEfg(u) {
    try {
      let s = u.searchParams.get("efg");
      if (!s) return "";
      s = decodeURIComponent(s).replace(/-/g, "+").replace(/_/g, "/");
      while (s.length % 4) s += "=";
      return atob(s);
    } catch { return ""; }
  }

  function isVideoResource(entry) {
    let u;
    try { u = new URL(entry.name); } catch { return null; }
    if (!/^https?:$/.test(u.protocol)) return null;
    const isFile = /\.(mp4|mov|webm|m4v)$/i.test(u.pathname);
    const efg = decodeEfg(u);
    const looksVideo = isFile || /vencode|video/i.test(efg) || entry.initiatorType === "video";
    if (!looksVideo) return null;
    if (/\.(jpg|jpeg|png|webp|gif)$/i.test(u.pathname)) return null;
    return { u, efg };
  }

  // Which post is currently most visible on screen (via its <video>)
  function currentVisiblePostId() {
    let best = null, bestArea = 0;
    for (const v of document.querySelectorAll("video")) {
      const r = v.getBoundingClientRect();
      const w = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0));
      const h = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
      const area = w * h;
      if (area > bestArea) { bestArea = area; best = v; }
    }
    if (!best) return null;
    let el = best;
    for (let i = 0; i < 14 && el; i++) {
      const a = el.querySelector?.('a[href*="/post/"]');
      if (a) return ensurePost(a).post;
      el = el.parentElement;
    }
    return null;
  }

  function handleEntry(entry) {
    const res = isVideoResource(entry);
    if (!res) return;
    const { u, efg } = res;

    // Strip byte-range params so we fetch the FULL file
    u.searchParams.delete("bytestart");
    u.searchParams.delete("byteend");

    const key = u.origin + u.pathname;
    if (state.videos.has(key)) return;

    const post = currentVisiblePostId();
    const isAudioOnly = /audio/i.test(efg) && !/video/i.test(efg.replace(/audio/gi, ""));

    state.videos.set(key, {
      key,
      type: "video",
      url: u.toString(),
      audioOnly: isAudioOnly,
      postId: post ? post.id : "unassigned",
      postURL: post ? post.url : ""
    });
    if (post) post.media.add(key);
  }

  try { performance.setResourceTimingBufferSize(100000); } catch {}
  performance.getEntriesByType("resource").forEach(handleEntry);

  try {
    new PerformanceObserver(list => list.getEntries().forEach(handleEntry))
      .observe({ type: "resource", buffered: true });
  } catch (e) { log("PerformanceObserver unavailable:", e.message); }

  // ---------- IMAGES ----------
  function addImage(post, url) {
    if (!/^https?:\/\//i.test(url)) return;
    const key = "image|" + url;
    if (!state.images.has(key)) {
      state.images.set(key, { key, type: "image", url, postId: post.id, postURL: post.url });
    }
    post.media.add(key);
  }

  function scanContainer(container, post) {
    for (const img of container.querySelectorAll("img")) {
      const url = img.currentSrc || img.src || "";
      const alt = (img.alt || "").toLowerCase();
      if (!url || !/^https?:/i.test(url)) continue;
      if (/avatar|profile picture|profile photo/i.test(alt)) continue;
      if (img.naturalWidth && img.naturalHeight &&
          (img.naturalWidth < 150 || img.naturalHeight < 150)) continue;
      // Skip video poster thumbnails if image is inside a video wrapper
      addImage(post, url);
    }
  }

  function scanFeed() {
    for (const anchor of postLinks()) {
      const { post, container } = ensurePost(anchor);
      scanContainer(container, post);
    }
    // Drain any resources the observer may have missed
    performance.getEntriesByType("resource").forEach(handleEntry);
  }

  // ---------- scrolling (gradual so videos load) ----------
  function nudgeVideos() {
    for (const v of document.querySelectorAll("video")) {
      const r = v.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) {
        try { v.muted = true; v.play().catch(() => {}); } catch {}
      }
    }
  }

  async function scrollFeed() {
    window.scrollTo(0, 0);
    await sleep(800);

    let prevPosts = -1, prevVideos = -1, stable = 0;

    for (let i = 0; i < 600; i++) {
      scanFeed();
      nudgeVideos();
      await sleep(900);          // let videos start requesting
      scanFeed();

      btn.textContent =
        `Scanning... ${state.posts.size} posts, ${state.videos.size} videos`;

      const atBottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 50;

      if (state.posts.size === prevPosts && state.videos.size === prevVideos && atBottom) stable++;
      else stable = 0;

      prevPosts = state.posts.size;
      prevVideos = state.videos.size;

      if (stable >= 6) break;

      window.scrollBy(0, Math.round(innerHeight * 0.7));
      for (const el of document.querySelectorAll("main div, div")) {
        if (el.scrollHeight > el.clientHeight + 250 &&
            /auto|scroll/.test(getComputedStyle(el).overflowY)) {
          try { el.scrollTop += Math.round(innerHeight * 0.7); } catch {}
        }
      }
      await sleep(700);
    }
    scanFeed();
  }

  // ---------- file saving ----------
  function extensionOf(item) {
    try {
      const m = new URL(item.url).pathname.match(/\.(jpg|jpeg|png|webp|gif|mp4|mov|webm|m4v)$/i);
      if (m) return m[1].toLowerCase();
    } catch {}
    return item.type === "video" ? "mp4" : "jpg";
  }

  async function saveFile(folder, filename, url) {
    try {
      try { await folder.getFileHandle(filename); skipped++; return true; } catch {}

      const response = await fetch(url, { credentials: "omit" });
      if (!response.ok) throw new Error("HTTP " + response.status);

      const blob = await response.blob();
      if (!blob.size) throw new Error("Empty file");

      const handle = await folder.getFileHandle(filename, { create: true });
      const writer = await handle.createWritable();
      await writer.write(blob);
      await writer.close();
      saved++;
      return true;
    } catch (e) {
      failed++;
      if (!firstError) firstError = filename + ": " + e.message;
      errors.push({ file: filename, url, error: e.message });
      console.warn("[THREADS BACKUP] Failed:", filename, e);
      return false;
    }
  }

  async function writeText(folder, name, content) {
    const h = await folder.getFileHandle(name, { create: true });
    const w = await h.createWritable();
    await w.write(content);
    await w.close();
  }

  // ---------- main ----------
  btn.onclick = async () => {
    btn.disabled = true;
    saved = skipped = failed = 0;
    firstError = "";
    errors.length = 0;
    downloaded.length = 0;

    try {
      const parent = await window.showDirectoryPicker({ mode: "readwrite" });
      const username = getUsername();
      const root = await parent.getDirectoryHandle(
        safe(username + "_THREADS_BACKUP"), { create: true });
      const imagesFolder = await root.getDirectoryHandle("Images", { create: true });
      const videosFolder = await root.getDirectoryHandle("Videos", { create: true });

      await scrollFeed();

      const posts = [...state.posts.values()];
      const images = [...state.images.values()];
      const videos = [...state.videos.values()];

      log("Posts:", posts.length, "Images:", images.length, "Videos:", videos.length);

      if (!posts.length && !images.length && !videos.length) {
        await writeText(root, "diagnostic.json", JSON.stringify({
          url: location.href,
          postLinks: postLinks().length,
          allImages: document.images.length,
          allVideos: document.querySelectorAll("video").length,
          pageText: (document.querySelector("main")?.innerText || "").slice(0, 2500)
        }, null, 2));
        alert("Nothing detected. diagnostic.json saved in the backup folder.");
        return;
      }

      const all = [...videos, ...images];
      let index = 0;

      for (const item of all) {
        index++;
        const ext = extensionOf(item);
        const folder = item.type === "video" ? videosFolder : imagesFolder;
        const filename = safe(
          String(index).padStart(4, "0") + "_" + item.postId +
          (item.audioOnly ? "_audio" : "") + "." + ext
        );

        btn.textContent = `Downloading ${index}/${all.length} | Saved ${saved}`;
        const ok = await saveFile(folder, filename, item.url);
        downloaded.push({ file: filename, type: item.type, post: item.postURL, downloaded: ok });
        await sleep(150);
      }

      const rows = [["Post ID", "Post URL", "Text", "Media Count"]];
      for (const p of posts) rows.push([p.id, p.url, p.text, p.media.size]);
      const csv = "\ufeff" + rows.map(r =>
        r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(",")).join("\r\n");
      await writeText(root, "posts.csv", csv);

      await writeText(root, "backup-report.json", JSON.stringify({
        profile: location.href, username,
        finishedAt: new Date().toISOString(),
        postsDiscovered: posts.length,
        imagesDiscovered: images.length,
        videosDiscovered: videos.length,
        downloaded: saved, alreadyExisted: skipped, failed,
        files: downloaded
      }, null, 2));

      if (errors.length)
        await writeText(root, "failed_downloads.json", JSON.stringify(errors, null, 2));

      btn.textContent = `Finished: ${saved} saved`;
      alert(
        "Backup finished.\n\n" +
        "Posts: " + posts.length + "\n" +
        "Images: " + images.length + "\n" +
        "Videos: " + videos.length + "\n" +
        "Saved: " + saved + "\nAlready existed: " + skipped + "\nFailed: " + failed +
        (firstError ? "\n\nFirst error: " + firstError : "")
      );
    } catch (e) {
      console.error(e);
      alert("Backup stopped: " + e.message);
    } finally {
      btn.disabled = false;
      if (btn.textContent.startsWith("Downloading") || btn.textContent.startsWith("Scanning"))
        btn.textContent = "Download Threads Backup";
    }
  };

  log("Threads Backup V3 ready. Click the purple button.");
})();
