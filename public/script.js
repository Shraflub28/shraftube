const API_URL = "http://localhost:3000/api";
let sidebarOpen = true;

// DOM Elements
const menuBtn = document.getElementById("menuBtn");
const sidebar = document.getElementById("sidebar");
const mainContent = document.getElementById("mainContent");
const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const videosGrid = document.getElementById("videosGrid");
const loading = document.getElementById("loading");
const videoPlayerSection = document.getElementById("videoPlayerSection");
const backBtn = document.getElementById("backBtn");
const categories = document.getElementById("categories");

// Initialize
document.addEventListener("DOMContentLoaded", () => {
  checkServerHealth();
  loadTrendingVideos();
  setupEventListeners();
});

// Event Listeners
function setupEventListeners() {
  menuBtn.addEventListener("click", toggleSidebar);
  searchForm.addEventListener("submit", handleSearch);
  backBtn.addEventListener("click", hideVideoPlayer);

  // Category buttons
  document.querySelectorAll(".category-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      document
        .querySelectorAll(".category-btn")
        .forEach((b) => b.classList.remove("active"));
      e.target.classList.add("active");

      const query = e.target.dataset.query;
      if (query) {
        searchVideos(query);
      } else {
        loadTrendingVideos();
      }
    });
  });

  // Sidebar links
  document.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      document
        .querySelectorAll(".nav-link")
        .forEach((l) => l.classList.remove("active"));
      e.currentTarget.classList.add("active");

      const action = e.currentTarget.dataset.action;
      if (action === "trending" || action === "home") {
        hideVideoPlayer();
        loadTrendingVideos();
      }
    });
  });
}

function toggleSidebar() {
  sidebarOpen = !sidebarOpen;
  sidebar.classList.toggle("hidden");
  mainContent.classList.toggle("expanded");
}

function handleSearch(e) {
  e.preventDefault();
  const query = searchInput.value.trim();
  if (query) {
    hideVideoPlayer();
    searchVideos(query);
  }
}

// API Calls
async function checkServerHealth() {
  try {
    const response = await fetch(`${API_URL}/health`);
    const data = await response.json();
    if (!data.youtubeReady) {
      console.warn("YouTube.js not ready yet");
    }
  } catch (error) {
    console.error("Server not reachable:", error);
    showError("Cannot connect to server. Make sure the backend is running.");
  }
}

async function loadTrendingVideos() {
  showLoading();
  try {
    const response = await fetch(`${API_URL}/trending`);
    const data = await response.json();

    if (data.success) {
      displayVideos(data.videos);
    } else {
      showError("Failed to load trending videos");
    }
  } catch (error) {
    console.error("Error loading trending videos:", error);
    showError("Failed to load trending videos");
  }
}

async function searchVideos(query) {
  showLoading();
  try {
    const response = await fetch(
      `${API_URL}/search?q=${encodeURIComponent(query)}`,
    );
    const data = await response.json();

    if (data.success) {
      displayVideos(data.videos);
    } else {
      showError("Failed to search videos");
    }
  } catch (error) {
    console.error("Error searching videos:", error);
    showError("Failed to search videos");
  }
}

async function playVideo(videoId) {
  showLoading();

  try {
    // Fetch video details
    const response = await fetch(`${API_URL}/video/${videoId}`);
    const data = await response.json();

    if (!data.success) {
      throw new Error("Failed to load video");
    }

    const video = data.video;

    hideLoading();

    // Hide videos grid
    videosGrid.style.display = "none";
    categories.style.display = "none";

    // Show video player
    videoPlayerSection.style.display = "block";

    // Set video player
    const videoPlayer = document.getElementById("videoPlayer");
    videoPlayer.src = `https://www.youtube.com/embed/${videoId}?autoplay=1`;

    // Set video info
    document.getElementById("videoTitle").textContent = video.title;
    document.getElementById("videoViews").textContent =
      formatNumber(video.viewCount) + " views";
    document.getElementById("likeCount").textContent = formatNumber(
      video.likeCount,
    );
    document.getElementById("channelName").textContent = video.author;
    document.getElementById("channelSubs").textContent =
      video.subscriberCount || "Subscribe";
    document.getElementById("videoDescription").textContent =
      video.description || "No description available";

    // Set channel avatar
    const channelAvatar = document.getElementById("channelAvatar");
    if (video.authorThumbnail) {
      channelAvatar.src = video.authorThumbnail;
    }

    // Load comments
    loadComments(videoId);

    // Load suggestions
    loadSuggestions(videoId);

    // Scroll to top
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (error) {
    console.error("Error loading video:", error);
    showError("Failed to load video");
    hideLoading();
  }
}

async function loadComments(videoId) {
  try {
    const response = await fetch(`${API_URL}/video/${videoId}/comments`);
    const data = await response.json();

    if (data.success && data.comments) {
      const commentsList = document.getElementById("commentsList");
      document.getElementById("commentsCount").textContent =
        `${data.comments.length} Comments`;

      commentsList.innerHTML = data.comments
        .slice(0, 10)
        .map(
          (comment) => `
                <div class="comment">
                    <div class="channel-avatar">
                        ${comment.authorThumbnail ? `<img src="${comment.authorThumbnail}" alt="${escapeHtml(comment.author)}">` : ""}
                    </div>
                    <div class="comment-content">
                        <div class="comment-author">
                            ${escapeHtml(comment.author)}
                            ${comment.isVerified ? '<i class="fas fa-check-circle verified"></i>' : ""}
                            ${comment.isOwner ? '<span class="verified">(Owner)</span>' : ""}
                        </div>
                        <div class="comment-text">${escapeHtml(comment.text)}</div>
                        <div class="comment-stats">
                            <i class="fas fa-thumbs-up"></i> ${comment.likeCount}
                            <span style="margin-left: 16px;">${comment.publishedTime}</span>
                        </div>
                    </div>
                </div>
            `,
        )
        .join("");
    }
  } catch (error) {
    console.error("Error loading comments:", error);
    document.getElementById("commentsList").innerHTML =
      '<p style="color: var(--text-secondary);">Comments unavailable</p>';
  }
}

async function loadSuggestions(videoId) {
  try {
    const response = await fetch(`${API_URL}/suggestions/${videoId}`);
    const data = await response.json();

    if (data.success && data.suggestions) {
      const container = document.getElementById("suggestionsContainer");
      container.innerHTML = data.suggestions
        .slice(0, 15)
        .map(
          (video) => `
                <div class="suggestion-card" onclick="playVideo('${video.id}')">
                    <div class="suggestion-thumbnail">
                        <img src="${video.thumbnail}" alt="${escapeHtml(video.title)}">
                        ${video.duration ? `<span class="video-duration">${video.duration}</span>` : ""}
                    </div>
                    <div class="suggestion-info">
                        <div class="suggestion-title">${escapeHtml(video.title)}</div>
                        <div class="suggestion-channel">${escapeHtml(video.author)}</div>
                        <div class="suggestion-stats">${video.viewCount} • ${video.publishedTime}</div>
                    </div>
                </div>
            `,
        )
        .join("");
    }
  } catch (error) {
    console.error("Error loading suggestions:", error);
  }
}

function hideVideoPlayer() {
  videoPlayerSection.style.display = "none";
  videosGrid.style.display = "grid";
  categories.style.display = "flex";
  document.getElementById("videoPlayer").src = "";
  document.getElementById("commentsList").innerHTML = "";
  document.getElementById("suggestionsContainer").innerHTML = "";
}

// Display Videos
function displayVideos(videos) {
  hideLoading();
  videosGrid.innerHTML = "";

  if (!videos || videos.length === 0) {
    videosGrid.innerHTML =
      '<p style="grid-column: 1/-1; text-align: center; color: var(--text-secondary);">No videos found</p>';
    return;
  }

  videos.forEach((video) => {
    const videoCard = createVideoCard(video);
    videosGrid.appendChild(videoCard);
  });
}

function createVideoCard(video) {
  const card = document.createElement("div");
  card.className = "video-card";
  card.onclick = () => playVideo(video.id);

  const thumbnail = video.thumbnail || video.thumbnails?.[0]?.url || "";
  const authorThumb = video.authorThumbnail || "";

  card.innerHTML = `
        <div class="video-thumbnail">
            <img src="${thumbnail}" alt="${escapeHtml(video.title)}" loading="lazy">
            <span class="video-duration">${video.duration || "LIVE"}</span>
        </div>
        <div class="video-details">
            <div class="channel-avatar">
                ${authorThumb ? `<img src="${authorThumb}" alt="${escapeHtml(video.author)}">` : ""}
            </div>
            <div class="video-meta">
                <h3 class="video-title">${escapeHtml(video.title)}</h3>
                <p class="channel-name">${escapeHtml(video.author)}</p>
                <p class="video-stats">${video.viewCount} • ${video.publishedTime}</p>
            </div>
        </div>
    `;

  return card;
}

// Utility Functions
function formatNumber(num) {
  if (!num) return "0";
  if (typeof num === "string") return num;

  if (num >= 1000000000) {
    return (num / 1000000000).toFixed(1) + "B";
  }
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + "M";
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + "K";
  }
  return num.toString();
}

function escapeHtml(text) {
  if (!text) return "";
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function showLoading() {
  loading.style.display = "flex";
}

function hideLoading() {
  loading.style.display = "none";
}

function showError(message) {
  hideLoading();
  videosGrid.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 60px 0;">
            <i class="fas fa-exclamation-circle" style="font-size: 48px; color: var(--accent-color); margin-bottom: 16px;"></i>
            <p style="color: var(--text-secondary); font-size: 18px;">${message}</p>
        </div>
    `;
}
