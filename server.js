const express = require("express");
const cors = require("cors");
const { Innertube } = require("youtubei.js");
const path = require("path");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

// Initialize YouTube client
let youtube;

(async () => {
  try {
    youtube = await Innertube.create();
    console.log("✅ YouTube.js initialized successfully");
  } catch (error) {
    console.error("❌ Failed to initialize YouTube.js:", error);
  }
})();

// Routes

// Home/Trending Videos
app.get("/api/trending", async (req, res) => {
  try {
    const trending = await youtube.getTrending();
    const videos = trending.videos.map((video) => ({
      id: video.id,
      title: video.title.text,
      thumbnail: video.thumbnails[0]?.url,
      thumbnails: video.thumbnails,
      duration: video.duration?.text || "LIVE",
      author: video.author.name,
      authorId: video.author.id,
      authorThumbnail: video.author.best_thumbnail?.url,
      viewCount: video.view_count?.text || "0 views",
      publishedTime: video.published.text,
      badges: video.badges?.map((b) => b.label) || [],
    }));

    res.json({ success: true, videos });
  } catch (error) {
    console.error("Error fetching trending:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Search Videos
app.get("/api/search", async (req, res) => {
  try {
    const query = req.query.q;
    if (!query) {
      return res
        .status(400)
        .json({ success: false, error: "Query parameter required" });
    }

    const search = await youtube.search(query, { type: "video" });
    const videos = search.videos.map((video) => ({
      id: video.id,
      title: video.title.text,
      thumbnail: video.thumbnails[0]?.url,
      thumbnails: video.thumbnails,
      duration: video.duration?.text || "LIVE",
      author: video.author.name,
      authorId: video.author.id,
      authorThumbnail: video.author.best_thumbnail?.url,
      viewCount: video.view_count?.text || "0 views",
      publishedTime: video.published.text,
      badges: video.badges?.map((b) => b.label) || [],
    }));

    res.json({ success: true, videos });
  } catch (error) {
    console.error("Error searching videos:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get Video Details
app.get("/api/video/:id", async (req, res) => {
  try {
    const videoId = req.params.id;
    const info = await youtube.getInfo(videoId);

    const videoData = {
      id: info.basic_info.id,
      title: info.basic_info.title,
      description: info.basic_info.short_description,
      duration: info.basic_info.duration,
      viewCount: info.basic_info.view_count,
      likeCount: info.basic_info.like_count,
      isLiveContent: info.basic_info.is_live_content,
      author: info.basic_info.channel.name,
      authorId: info.basic_info.channel.id,
      authorThumbnail: info.basic_info.channel.thumbnails?.[0]?.url,
      subscriberCount: info.basic_info.channel.subscriber_count,
      thumbnails: info.basic_info.thumbnail,
      uploadDate: info.basic_info.publish_date,
      category: info.basic_info.category,
    };

    res.json({ success: true, video: videoData });
  } catch (error) {
    console.error("Error fetching video details:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get Video Comments
app.get("/api/video/:id/comments", async (req, res) => {
  try {
    const videoId = req.params.id;
    const info = await youtube.getInfo(videoId);
    const comments = await info.getComments();

    const commentsList = comments.contents.map((comment) => ({
      author: comment.author.name,
      authorThumbnail: comment.author.thumbnails?.[0]?.url,
      text: comment.text.text,
      likeCount: comment.vote_count,
      publishedTime: comment.published.text,
      isOwner: comment.author.is_channel_owner,
      isVerified: comment.author.is_verified,
    }));

    res.json({ success: true, comments: commentsList });
  } catch (error) {
    console.error("Error fetching comments:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get Channel Info
app.get("/api/channel/:id", async (req, res) => {
  try {
    const channelId = req.params.id;
    const channel = await youtube.getChannel(channelId);

    const channelData = {
      id: channel.header.id,
      name: channel.header.title.text,
      thumbnail: channel.header.author.best_thumbnail?.url,
      subscriberCount: channel.header.subscribers?.text,
      description: channel.header.description,
      banner: channel.header.banner?.[0]?.url,
    };

    res.json({ success: true, channel: channelData });
  } catch (error) {
    console.error("Error fetching channel:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get Suggestions/Recommendations
app.get("/api/suggestions/:id", async (req, res) => {
  try {
    const videoId = req.params.id;
    const info = await youtube.getInfo(videoId);
    const related =
      info.watch_next_feed?.filter((item) => item.type === "Video") || [];

    const suggestions = related.map((video) => ({
      id: video.id,
      title: video.title.text,
      thumbnail: video.thumbnails[0]?.url,
      thumbnails: video.thumbnails,
      duration: video.duration?.text,
      author: video.author.name,
      authorId: video.author.id,
      viewCount: video.view_count?.text || "0 views",
      publishedTime: video.published.text,
    }));

    res.json({ success: true, suggestions });
  } catch (error) {
    console.error("Error fetching suggestions:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Server is running",
    youtubeReady: !!youtube,
  });
});

// Serve frontend
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
