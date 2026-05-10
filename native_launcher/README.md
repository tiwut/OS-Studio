# OS-Studio Native C++ Launcher

This is a lightweight C++ tool that wraps the OS-Studio web environment into a standalone native desktop window.

### What it does automatically
1. Runs `npm install` in the background to ensure dependencies are installed.
2. Runs `npm run dev` in the background to spawn the OS-Studio backend server and file watcher.
3. Opens a native desktop window using `QWebEngineView`, displaying the OS-Studio interface.

---

### Prerequisites (for local offline computers)

1. **Node.js**: Ensure Node.js and `npm` are installed.
2. **C++ Compiler & CMake**: Ensure CMake and a modern C++ compiler (GCC, Clang, or MSVC) are installed.
3. **Qt**: Install Qt (Qt5 or Qt6) with WebEngine components. 
   - *Ubuntu/Debian:* `sudo apt-get install qt6-base-dev qt6-webengine-dev cmake build-essential`
   - *Windows/Mac:* Download via the official Qt Maintenance Tool.

### How to Build & Run

1. Open a terminal and navigate to this folder (`native_launcher/`).
2. Build the launcher:
   ```bash
   mkdir build && cd build
   cmake ..
   make
   ```
3. Run the application:
   ```bash
   ./OS_Studio_Launcher
   ```

Enjoy OS-Dev purely offline!
