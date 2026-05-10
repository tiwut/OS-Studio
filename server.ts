import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import path from "path";
import { spawn } from "child_process";
import fs from "fs/promises";
import { fileURLToPath } from "url";
import os from "os";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let currentWorkspace: string | null = null;

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer);
  const PORT = 3000;

  app.use(express.json({ limit: "50mb" }));


  app.get("/api/workspace", (req, res) => {
    res.json({ workspace: currentWorkspace });
  });

  app.get("/api/settings", async (req, res) => {
    if (!currentWorkspace) return res.json({});
    try {
      const confPath = path.join(currentWorkspace, ".osstudio.conf");
      const content = await fs.readFile(confPath, "utf-8");
      res.json(JSON.parse(content));
    } catch (err) {
      res.json({ binPath: "", isoPath: "", customCommands: [] });
    }
  });

  app.post("/api/settings", async (req, res) => {
    if (!currentWorkspace) return res.status(400).json({ error: "No workspace set" });
    try {
      const confPath = path.join(currentWorkspace, ".osstudio.conf");
      await fs.writeFile(confPath, JSON.stringify(req.body, null, 2), "utf-8");
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: String(err) });
    }
  });

  app.post("/api/workspace", async (req, res) => {
    const { path: wsPath } = req.body;
    try {
      const stat = await fs.stat(wsPath);
      if (stat.isDirectory()) {
        currentWorkspace = wsPath;
        res.json({ success: true, workspace: currentWorkspace });
      } else {
        res.status(400).json({ error: "Path is not a directory" });
      }
    } catch (err) {
      res.status(400).json({ error: "Directory does not exist" });
    }
  });

  app.get("/api/fs/explore", async (req, res) => {
    try {
      let dirPath = req.query.path ? String(req.query.path) : (os.platform() === 'win32' ? 'C:\\' : os.homedir());
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      const folders = entries
        .filter(e => e.isDirectory() && !e.name.startsWith('.'))
        .map(e => ({ name: e.name, path: path.join(dirPath, e.name) }))
        .sort((a, b) => a.name.localeCompare(b.name));
      const parent = path.dirname(dirPath);
      res.json({ current: dirPath, parent: parent !== dirPath ? parent : null, folders });
    } catch (err) {
      res.status(500).json({ error: String(err) });
    }
  });

  app.get("/api/files", async (req, res) => {
    try {
      if (!currentWorkspace && process.env.NODE_ENV !== "production") {
        return res.json([]); 
      }
      const rootPath = currentWorkspace || process.cwd();
      const files = await getFiles(rootPath);
      res.json(files);
    } catch (error) {
      res.status(500).json({ error: String(error) });
    }
  });

  app.get("/api/file", async (req, res) => {
    const filePath = req.query.path as string;
    if (!filePath) return res.status(400).json({ error: "Path is required" });
    try {
      const rootPath = currentWorkspace || process.cwd();
      const content = await fs.readFile(path.join(rootPath, filePath), "utf-8");
      res.json({ content });
    } catch (error) {
      res.status(500).json({ error: String(error) });
    }
  });

  app.post("/api/file", async (req, res) => {
    const { path: filePath, content, encoding = "utf-8" } = req.body;
    try {
      const rootPath = currentWorkspace || process.cwd();
      const fullPath = path.join(rootPath, filePath);
      await fs.mkdir(path.dirname(fullPath), { recursive: true });
      if (encoding === "base64") {
        await fs.writeFile(fullPath, Buffer.from(content, "base64"));
      } else {
        await fs.writeFile(fullPath, content, "utf-8");
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: String(error) });
    }
  });
  
  app.get("/api/sysinfo", (req, res) => {
    res.json({
      platform: os.platform(),
      arch: os.arch(),
      cpus: os.cpus().length,
      model: os.cpus()[0]?.model || "Unknown",
      totalmem: os.totalmem(),
      freemem: os.freemem(),
      uptime: os.uptime(),
      loadavg: os.loadavg()
    });
  });

  app.post("/api/exec", async (req, res) => {
    const { command } = req.body;
    try {
      const output = await execPromise(command);
      res.json({ output, success: true });
    } catch (error: any) {
      res.status(500).json({ output: String(error), success: false });
    }
  });

  app.get("/api/dependencies", async (req, res) => {
    const deps = ["git", "gcc", "make", "nasm", "rustc", "qemu-system-x86_64", "g++", "xorriso"];
    const status = await Promise.all(
      deps.map(async (dep) => {
        try {
          const cmd = process.platform === 'win32' ? `where ${dep}` : `which ${dep}`;
          await execPromise(cmd);
          return { name: dep, installed: true };
        } catch {
          return { name: dep, installed: false };
        }
      })
    );
    res.json(status);
  });

  io.on("connection", (socket) => {
    console.log("Terminal connection established");
    
    const shell = process.platform === "win32" ? "cmd.exe" : "python3";
    const shellArgs = process.platform === "win32" ? [] : ["-u", "-c", "import pty; pty.spawn('/bin/bash')"];
    
    let terminal = spawn(shell, shellArgs, {
      cwd: currentWorkspace || process.cwd(),
      env: { ...process.env, TERM: 'xterm-256color' },
    });

    terminal.on('error', () => {
      terminal = spawn("bash", ["-i"], {
        cwd: currentWorkspace || process.cwd(),
        env: { ...process.env, TERM: 'xterm-256color' },
      });
      attachListeners(terminal);
    });

    const attachListeners = (term: any) => {
      term.stdout.on("data", (data: Buffer) => {
        socket.emit("terminal:output", data.toString());
      });

      term.stderr.on("data", (data: Buffer) => {
        socket.emit("terminal:output", data.toString());
      });

      socket.on("terminal:input", (data) => {
        term.stdin.write(data);
      });

      socket.on("disconnect", () => {
        term.kill();
      });
    };

    attachListeners(terminal);
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

async function getFiles(dir: string, baseDir: string = ""): Promise<any[]> {
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    const files = await Promise.all(
      entries.map(async (entry) => {
        const relativePath = path.join(baseDir, entry.name);
        try {
          if (entry.isDirectory()) {
            if (entry.name === "node_modules" || entry.name === ".git" || entry.name === "dist") return null;
            if (dir === "/" && (entry.name === "proc" || entry.name === "sys" || entry.name === "dev" || entry.name === "run")) return null;
            return {
              name: entry.name,
              path: relativePath,
              type: "directory",
              children: await getFiles(path.join(dir, entry.name), relativePath),
            };
          }
          return { name: entry.name, path: relativePath, type: "file" };
        } catch (e) {
          return null;
        }
      })
    );
    return files.filter(Boolean);
  } catch (err) {
    return [];
  }
}

function execPromise(command: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const { exec } = require("child_process");
    exec(command, (error: any, stdout: string, stderr: string) => {
      if (error) reject(stderr || error.message);
      else resolve(stdout);
    });
  });
}

startServer();
