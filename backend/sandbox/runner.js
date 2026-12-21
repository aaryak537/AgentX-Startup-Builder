const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");

const SANDBOX_DIR = __dirname;
const TEMP_DIR = path.join(SANDBOX_DIR, "temp");
const CODE_FILE = path.join(TEMP_DIR, "code.js");
const REPO_ROOT = path.resolve(SANDBOX_DIR, "../..");
const IMAGE_NAME = "agentx-sandbox:local";

function runCommand(command, args, options = {}) {
    return new Promise((resolve) => {
        execFile(command, args, {
            cwd: REPO_ROOT,
            timeout: options.timeout || 60000,
            maxBuffer: 1024 * 1024,
            windowsHide: true
        }, (error, stdout, stderr) => {
            resolve({
                success: !error,
                output: String(stdout || ""),
                logs: String(stderr || error?.message || "")
            });
        });
    });
}

async function runDocker(code) {
    if (typeof code !== "string" || !code.trim()) {
        return { success: false, logs: "Code must be a non-empty string." };
    }
    if (code.length > 100000) {
        return { success: false, logs: "Code exceeds the 100 KB sandbox limit." };
    }

    try {
        fs.mkdirSync(TEMP_DIR, { recursive: true });
        fs.writeFileSync(CODE_FILE, code, { encoding: "utf8", mode: 0o600 });

        const build = await runCommand("docker", [
            "build", "--tag", IMAGE_NAME, "--file",
            path.join(SANDBOX_DIR, "DockerFile"), SANDBOX_DIR
        ], { timeout: 120000 });

        if (!build.success) {
            return { success: false, logs: build.logs || "Docker image build failed." };
        }

        const run = await runCommand("docker", [
            "run", "--rm",
            "--network", "none",
            "--memory", "128m",
            "--memory-swap", "128m",
            "--cpus", "0.5",
            "--pids-limit", "64",
            "--read-only",
            "--cap-drop", "ALL",
            "--security-opt", "no-new-privileges",
            "--tmpfs", "/tmp:rw,noexec,nosuid,size=16m",
            IMAGE_NAME
        ], { timeout: 15000 });

        return {
            success: run.success,
            output: run.output,
            logs: run.logs
        };
    } catch (error) {
        return {
            success: false,
            logs: error.code === "ENOENT"
                ? "Docker is not installed or is not available on the server PATH."
                : error.message
        };
    } finally {
        try {
            if (fs.existsSync(CODE_FILE)) fs.unlinkSync(CODE_FILE);
        } catch (cleanupError) {
            console.error("[AgentX Sandbox] Cleanup failed:", cleanupError.message);
        }
    }
}

module.exports = runDocker;
