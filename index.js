
import { spawn } from "node:child_process";

const STREAM_KEY = "6s6g-s2xm-92rs-j5zj-20uj";
const RTMP_URL = "rtmp://a.rtmp.youtube.com/live2";

if (!STREAM_KEY) {
    throw new Error("STREAM_KEY belum diatur!");
}

const args = [
    "-hide_banner",
    "-loglevel", "warning",

    "-stream_loop", "-1",
    "-re",
    "-i", "video.mp4",

    "-stream_loop", "-1",
    "-re",
    "-i", "audio.mp3",

    "-map", "0:v:0",
    "-map", "1:a:0",

    "-c:v", "libx264",
    "-preset", "veryfast",
    "-tune", "zerolatency",
    "-b:v", "6000k",
    "-maxrate", "6000k",
    "-bufsize", "12000k",
    "-pix_fmt", "yuv420p",
    "-r", "30",
    "-g", "60",
    "-sc_threshold", "0",

    "-c:a", "aac",
    "-b:a", "160k",
    "-ar", "44100",
    "-ac", "2",

    "-flvflags", "no_duration_filesize",
    "-f", "flv",

    `${RTMP_URL}/${STREAM_KEY}`
];

let ffmpegProcess = null;
let stopping = false;
let reconnectTimer = null;

function start() {
    if (stopping || ffmpegProcess) return;

    console.log("[LIVE] Connecting to YouTube...");

    const child = spawn("ffmpeg", args, {
        stdio: ["ignore", "ignore", "pipe"]
    });

    ffmpegProcess = child;

    child.stderr.on("data", data => {
        const message = data.toString().trim();
        if (message) console.log(`[FFmpeg] ${message}`);
    });

    child.once("error", error => {
        console.error("[ERROR]", error.message);
    });

    child.once("close", (code, signal) => {
        if (ffmpegProcess === child) {
            ffmpegProcess = null;
        }

        if (stopping) return;

        console.log(`[LIVE] Disconnected (${code}/${signal})`);
        console.log("[LIVE] Reconnecting in 5 seconds...");

        reconnectTimer = setTimeout(start, 5000);
    });
}

function shutdown() {
    if (stopping) return;

    stopping = true;

    console.log("\n[LIVE] Stopping...");

    clearTimeout(reconnectTimer);

    if (ffmpegProcess) {
        ffmpegProcess.kill("SIGTERM");
    }
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);

start();
