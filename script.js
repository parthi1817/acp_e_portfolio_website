/* ==========================================================================
   NAVIGATION & ACTIVE STATE TRACKING (Intersection Observer)
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
    const sections = document.querySelectorAll('section');
    const navLinks = document.querySelectorAll('.nav-link');
    
    // Smooth scrolling active link tracker
    const observerOptions = {
        root: null,
        rootMargin: '-30% 0px -60% 0px',
        threshold: 0
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const id = entry.target.getAttribute('id');
                navLinks.forEach(link => {
                    link.classList.remove('active');
                    if (link.getAttribute('href') === `#${id}`) {
                        link.classList.add('active');
                    }
                });
            }
        });
    }, observerOptions);

    sections.forEach(section => observer.observe(section));

    /* ==========================================================================
       MOBILE NAVIGATION SIDEBAR TOGGLER
       ========================================================================== */
    const navToggle = document.querySelector('.nav-toggle');
    const sidebar = document.querySelector('.sidebar');

    if (navToggle && sidebar) {
        navToggle.addEventListener('click', () => {
            sidebar.classList.toggle('open');
            const icon = navToggle.querySelector('i');
            if (sidebar.classList.contains('open')) {
                icon.className = 'fa-solid fa-xmark';
            } else {
                icon.className = 'fa-solid fa-bars';
            }
        });

        // Close sidebar when clicking any navigation link on mobile
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                sidebar.classList.remove('open');
                const icon = navToggle.querySelector('i');
                icon.className = 'fa-solid fa-bars';
            });
        });
    }

    /* ==========================================================================
       GLASSMORPHIC SPOTLIGHT CARD EFFECTS
       ========================================================================== */
    const glassCards = document.querySelectorAll('.glass-card');
    glassCards.forEach(card => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            card.style.setProperty('--mouse-x', `${x}px`);
            card.style.setProperty('--mouse-y', `${y}px`);
        });
    });

    /* ==========================================================================
       ALGORITHMS TAB INTERACTION
       ========================================================================== */
    const algoBtns = document.querySelectorAll('.algo-tab-btn');
    const algoContents = document.querySelectorAll('.algo-tab-content');

    algoBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.getAttribute('data-tab');
            
            algoBtns.forEach(b => b.classList.remove('active'));
            algoContents.forEach(c => c.classList.remove('active'));

            btn.classList.add('active');
            const targetEl = document.getElementById(target);
            if (targetEl) targetEl.classList.add('active');
        });
    });

    /* ==========================================================================
       CODE VIEWER TAB INTERACTION
       ========================================================================== */
    const codeBtns = document.querySelectorAll('.code-tab-btn');
    const codeBlocks = document.querySelectorAll('.code-block');

    codeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.getAttribute('data-code');

            codeBtns.forEach(b => b.classList.remove('active'));
            codeBlocks.forEach(c => c.classList.remove('active'));

            btn.classList.add('active');
            const targetEl = document.getElementById(target);
            if (targetEl) targetEl.classList.add('active');
        });
    });

    // Initialize ASCII Canvas Array
    initCanvas();
    redrawCanvasOutput();

    // Set Enter key trigger on CLI input console
    const termInput = document.getElementById('terminal-cli-input');
    if (termInput) {
        termInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                submitTerminalCommand();
            }
        });
    }
});

/* ==========================================================================
   2D GRAPHICS EDITOR CANVAS EMULATOR ENGINE
   ========================================================================== */
const CANVAS_ROWS = 40;
const CANVAS_COLS = 80;
const MAX_OBJECTS = 100;

let canvasBuffer = [];
let objectDatabase = []; // Array storing objects { id, type, x1, y1, x2, y2, x3, y3, glyph, active }
let objectIdCounter = 1;
let activeMacroInterval = null;
let currentMacroId = 0;

// Initialize blank canvas using spaces and boundaries
function initCanvas() {
    canvasBuffer = [];
    for (let r = 0; r < CANVAS_ROWS; r++) {
        const row = [];
        for (let c = 0; c < CANVAS_COLS; c++) {
            // Draw background dots for empty space grid visibility
            row.push('.');
        }
        canvasBuffer.push(row);
    }
}

// Convert 2D canvas character matrix to string buffer and output to HTML grid
function redrawCanvasOutput() {
    const canvasEl = document.getElementById('ascii-canvas-grid');
    if (!canvasEl) return;
    
    let renderString = "";
    for (let r = 0; r < CANVAS_ROWS; r++) {
        renderString += canvasBuffer[r].join('') + '\n';
    }
    canvasEl.textContent = renderString;
}

// Clear canvas buffer grid (fill with dots)
function clearCanvasBuffer() {
    for (let r = 0; r < CANVAS_ROWS; r++) {
        for (let c = 0; c < CANVAS_COLS; c++) {
            canvasBuffer[r][c] = '.';
        }
    }
}

// Iterate over active database items, rasterize parameters, and display canvas
function redrawAll() {
    clearCanvasBuffer();
    let activeCount = 0;

    objectDatabase.forEach(obj => {
        if (obj.active) {
            activeCount++;
            if (obj.type === 'line') {
                rasterizeLine(obj.x1, obj.y1, obj.x2, obj.y2, obj.glyph);
            } else if (obj.type === 'rect') {
                rasterizeRectangle(obj.x1, obj.y1, obj.x2, obj.y2, obj.glyph);
            } else if (obj.type === 'circle') {
                rasterizeCircle(obj.x1, obj.y1, obj.x2, obj.glyph);
            } else if (obj.type === 'tri') {
                rasterizeTriangle(obj.x1, obj.y1, obj.x2, obj.y2, obj.x3, obj.y3, obj.glyph);
            }
        }
    });

    document.getElementById('active-object-count').textContent = activeCount;
    redrawCanvasOutput();
}

/* ==========================================================================
   RASTERIZATION ALGORITHMS (PORTED FROM C CODE)
   ========================================================================== */

// Coordinate bounds checking helper
function setPixel(x, y, glyph) {
    if (x >= 0 && x < CANVAS_COLS && y >= 0 && y < CANVAS_ROWS) {
        canvasBuffer[y][x] = glyph;
    }
}

// 1. Bresenham's Integer Line Drawing Algorithm
function rasterizeLine(x1, y1, x2, y2, glyph) {
    x1 = Math.floor(x1);
    y1 = Math.floor(y1);
    x2 = Math.floor(x2);
    y2 = Math.floor(y2);

    const dx = Math.abs(x2 - x1);
    const dy = -Math.abs(y2 - y1);
    const sx = x1 < x2 ? 1 : -1;
    const sy = y1 < y2 ? 1 : -1;
    let err = dx + dy;

    while (true) {
        setPixel(x1, y1, glyph);
        if (x1 === x2 && y1 === y2) break;
        const e2 = 2 * err;
        if (e2 >= dy) {
            err += dy;
            x1 += sx;
        }
        if (e2 <= dx) {
            err += dx;
            y1 += sy;
        }
    }
}

// 2. Midpoint Circle Drawing Algorithm
function rasterizeCircle(cx, cy, r, glyph) {
    cx = Math.floor(cx);
    cy = Math.floor(cy);
    r = Math.floor(r);

    let x = 0;
    let y = r;
    let d = 3 - 2 * r;

    function circlePoints(cx, cy, x, y, glyph) {
        setPixel(cx + x, cy + y, glyph);
        setPixel(cx - x, cy + y, glyph);
        setPixel(cx + x, cy - y, glyph);
        setPixel(cx - x, cy - y, glyph);
        setPixel(cx + y, cy + x, glyph);
        setPixel(cx - y, cy + x, glyph);
        setPixel(cx + y, cy - x, glyph);
        setPixel(cx - y, cy - x, glyph);
    }

    circlePoints(cx, cy, x, y, glyph);
    while (y >= x) {
        x++;
        if (d > 0) {
            y--;
            d = d + 4 * (x - y) + 10;
        } else {
            d = d + 4 * x + 6;
        }
        circlePoints(cx, cy, x, y, glyph);
    }
}

// 3. Rectangle Draw Wrapper (4 interconnected lines)
function rasterizeRectangle(x1, y1, x2, y2, glyph) {
    rasterizeLine(x1, y1, x2, y1, glyph);
    rasterizeLine(x2, y1, x2, y2, glyph);
    rasterizeLine(x2, y2, x1, y2, glyph);
    rasterizeLine(x1, y2, x1, y1, glyph);
}

// 4. Triangle Draw Wrapper (3 interconnected lines)
function rasterizeTriangle(x1, y1, x2, y2, x3, y3, glyph) {
    rasterizeLine(x1, y1, x2, y2, glyph);
    rasterizeLine(x2, y2, x3, y3, glyph);
    rasterizeLine(x3, y3, x1, y1, glyph);
}

/* ==========================================================================
   TERMINAL COMMAND CONTROLLER & SHELL LOGGER
   ========================================================================== */

// Helper to write lines inside the CLI console log window
function logToTerminal(message, type = 'output') {
    const screen = document.getElementById('terminal-screen');
    if (!screen) return;

    const line = document.createElement('p');
    line.className = `term-line-${type}`;
    line.textContent = message;
    screen.appendChild(line);

    // Scroll container to bottom
    screen.scrollTop = screen.scrollHeight;
}

function clearTerminalLog() {
    const screen = document.getElementById('terminal-screen');
    if (screen) {
        screen.innerHTML = "";
        logToTerminal("Terminal buffer cleared. Ready for drawing commands...", "system");
    }
}

function stopCurrentMacro() {
    currentMacroId++;
    if (activeMacroInterval) {
        clearTimeout(activeMacroInterval);
        activeMacroInterval = null;
    }
}

// Parse input command string and handle execution
function submitTerminalCommand() {
    const inputEl = document.getElementById('terminal-cli-input');
    if (!inputEl) return;

    const fullCommand = inputEl.value.trim();
    if (!fullCommand) return;

    // Log the typed command in the terminal history log
    logToTerminal(`> ${fullCommand}`, 'input');
    inputEl.value = ""; // Reset input field

    // Parse parts
    const tokens = fullCommand.split(/\s+/);
    const mainCommand = tokens[0].toLowerCase();

    if (mainCommand === 'help') {
        logToTerminal("=== AVAILABLE COMMANDS ===", "system");
        logToTerminal("add line <x1> <y1> <x2> <y2> [glyph]       - Draw a straight line", "system");
        logToTerminal("add rect <x1> <y1> <x2> <y2> [glyph]       - Draw an empty rectangle outline", "system");
        logToTerminal("add circle <cx> <cy> <radius> [glyph]     - Draw a circle geometry", "system");
        logToTerminal("add tri <x1> <y1> <x2> <y2> <x3> <y3> [g]   - Draw a 3-sided triangle shape", "system");
        logToTerminal("list                                       - List all active objects database", "system");
        logToTerminal("delete <object_id>                         - Delete shape from vector list", "system");
        logToTerminal("modify <id> <coords...> [glyph]            - Mutate shape properties", "system");
        logToTerminal("clear                                      - Empty the database canvas completely", "system");
        return;
    }

    if (mainCommand === 'clear') {
        objectDatabase = [];
        objectIdCounter = 1;
        initCanvas();
        redrawAll();
        logToTerminal("[SUCCESS] Canvas and object structures wiped clean.", "success");
        return;
    }

    if (mainCommand === 'list') {
        const activeList = objectDatabase.filter(o => o.active);
        if (activeList.length === 0) {
            logToTerminal("Database contains 0 active structures.", "warning");
            return;
        }

        logToTerminal("ID  | TYPE      | PARAMS                           | GLYPH", "success");
        logToTerminal("---------------------------------------------------------", "success");
        activeList.forEach(o => {
            let pStr = "";
            if (o.type === 'line' || o.type === 'rect') pStr = `(${o.x1},${o.y1}) -> (${o.x2},${o.y2})`;
            else if (o.type === 'circle') pStr = `Ctr: (${o.x1},${o.y1}), Rad: ${o.x2}`;
            else if (o.type === 'tri') pStr = `(${o.x1},${o.y1}), (${o.x2},${o.y2}), (${o.x3},${o.y3})`;

            const idStr = String(o.id).padEnd(3);
            const typeStr = o.type.toUpperCase().padEnd(9);
            const paramStr = pStr.padEnd(32);
            logToTerminal(`${idStr} | ${typeStr} | ${paramStr} | ${o.glyph}`, "success");
        });
        return;
    }

    if (mainCommand === 'delete') {
        if (tokens.length < 2) {
            logToTerminal("[ERROR] Usage: delete <object_id>", "error");
            return;
        }
        const targetId = parseInt(tokens[1]);
        const targetIndex = objectDatabase.findIndex(o => o.id === targetId && o.active);

        if (targetIndex === -1) {
            logToTerminal(`[ERROR] Object with ID ${targetId} not found in database.`, "error");
            return;
        }

        objectDatabase[targetIndex].active = 0;
        redrawAll();
        logToTerminal(`[SUCCESS] Object ID ${targetId} successfully removed. Canvas redrawn.`, "success");
        return;
    }

    if (mainCommand === 'add') {
        if (tokens.length < 3) {
            logToTerminal("[ERROR] Invalid usage. Type 'help' to review syntax.", "error");
            return;
        }

        // Check object capacity limit
        const activeCount = objectDatabase.filter(o => o.active).length;
        if (activeCount >= MAX_OBJECTS) {
            logToTerminal(`[ERROR] Cannot allocate: canvas exceeds maximum storage capacity of ${MAX_OBJECTS} objects.`, "error");
            return;
        }

        const shapeType = tokens[1].toLowerCase();

        if (shapeType === 'line') {
            if (tokens.length < 6) {
                logToTerminal("[ERROR] Usage: add line <x1> <y1> <x2> <y2> [glyph]", "error");
                return;
            }
            const x1 = parseInt(tokens[2]);
            const y1 = parseInt(tokens[3]);
            const x2 = parseInt(tokens[4]);
            const y2 = parseInt(tokens[5]);
            const glyph = tokens[6] ? tokens[6].charAt(0) : '#';

            if (isNaN(x1) || isNaN(y1) || isNaN(x2) || isNaN(y2)) {
                logToTerminal("[ERROR] Coordinates must be valid integers.", "error");
                return;
            }
            // Input Validation check boundaries
            if (x1 < 0 || x1 >= CANVAS_COLS || x2 < 0 || x2 >= CANVAS_COLS ||
                y1 < 0 || y1 >= CANVAS_ROWS || y2 < 0 || y2 >= CANVAS_ROWS) {
                logToTerminal("[ERROR] Coordinates are out of bounds (Canvas width 80, height 40).", "error");
                return;
            }

            const newObj = {
                id: objectIdCounter++,
                type: 'line',
                x1, y1, x2, y2,
                x3: 0, y3: 0,
                glyph,
                active: 1
            };
            objectDatabase.push(newObj);
            redrawAll();
            logToTerminal(`[SUCCESS] Line added (Object ID: ${newObj.id}).`, "success");
        } 
        else if (shapeType === 'rect') {
            if (tokens.length < 6) {
                logToTerminal("[ERROR] Usage: add rect <x1> <y1> <x2> <y2> [glyph]", "error");
                return;
            }
            const x1 = parseInt(tokens[2]);
            const y1 = parseInt(tokens[3]);
            const x2 = parseInt(tokens[4]);
            const y2 = parseInt(tokens[5]);
            const glyph = tokens[6] ? tokens[6].charAt(0) : '#';

            if (isNaN(x1) || isNaN(y1) || isNaN(x2) || isNaN(y2)) {
                logToTerminal("[ERROR] Coordinates must be valid integers.", "error");
                return;
            }
            if (x1 < 0 || x1 >= CANVAS_COLS || x2 < 0 || x2 >= CANVAS_COLS ||
                y1 < 0 || y1 >= CANVAS_ROWS || y2 < 0 || y2 >= CANVAS_ROWS) {
                logToTerminal("[ERROR] Coordinates are out of bounds (Canvas width 80, height 40).", "error");
                return;
            }

            const newObj = {
                id: objectIdCounter++,
                type: 'rect',
                x1, y1, x2, y2,
                x3: 0, y3: 0,
                glyph,
                active: 1
            };
            objectDatabase.push(newObj);
            redrawAll();
            logToTerminal(`[SUCCESS] Rectangle added (Object ID: ${newObj.id}).`, "success");
        } 
        else if (shapeType === 'circle') {
            if (tokens.length < 5) {
                logToTerminal("[ERROR] Usage: add circle <cx> <cy> <radius> [glyph]", "error");
                return;
            }
            const cx = parseInt(tokens[2]);
            const cy = parseInt(tokens[3]);
            const r = parseInt(tokens[4]);
            const glyph = tokens[5] ? tokens[5].charAt(0) : '#';

            if (isNaN(cx) || isNaN(cy) || isNaN(r)) {
                logToTerminal("[ERROR] Values must be valid integers.", "error");
                return;
            }
            if (cx < 0 || cx >= CANVAS_COLS || cy < 0 || cy >= CANVAS_ROWS || r <= 0) {
                logToTerminal("[ERROR] Center coordinates out-of-bounds or radius is invalid.", "error");
                return;
            }

            const newObj = {
                id: objectIdCounter++,
                type: 'circle',
                x1: cx, y1: cy, x2: r, y2: 0,
                x3: 0, y3: 0,
                glyph,
                active: 1
            };
            objectDatabase.push(newObj);
            redrawAll();
            logToTerminal(`[SUCCESS] Circle added (Object ID: ${newObj.id}).`, "success");
        } 
        else if (shapeType === 'tri') {
            if (tokens.length < 8) {
                logToTerminal("[ERROR] Usage: add tri <x1> <y1> <x2> <y2> <x3> <y3> [glyph]", "error");
                return;
            }
            const x1 = parseInt(tokens[2]);
            const y1 = parseInt(tokens[3]);
            const x2 = parseInt(tokens[4]);
            const y2 = parseInt(tokens[5]);
            const x3 = parseInt(tokens[6]);
            const y3 = parseInt(tokens[7]);
            const glyph = tokens[8] ? tokens[8].charAt(0) : '#';

            if (isNaN(x1) || isNaN(y1) || isNaN(x2) || isNaN(y2) || isNaN(x3) || isNaN(y3)) {
                logToTerminal("[ERROR] Coordinates must be valid integers.", "error");
                return;
            }
            if (x1 < 0 || x1 >= CANVAS_COLS || x2 < 0 || x2 >= CANVAS_COLS || x3 < 0 || x3 >= CANVAS_COLS ||
                y1 < 0 || y1 >= CANVAS_ROWS || y2 < 0 || y2 >= CANVAS_ROWS || y3 < 0 || y3 >= CANVAS_ROWS) {
                logToTerminal("[ERROR] Coordinates are out of bounds.", "error");
                return;
            }

            const newObj = {
                id: objectIdCounter++,
                type: 'tri',
                x1, y1, x2, y2, x3, y3,
                glyph,
                active: 1
            };
            objectDatabase.push(newObj);
            redrawAll();
            logToTerminal(`[SUCCESS] Triangle added (Object ID: ${newObj.id}).`, "success");
        } 
        else {
            logToTerminal(`[ERROR] Unknown shape type '${shapeType}'.`, "error");
        }
        return;
    }

    if (mainCommand === 'modify') {
        if (tokens.length < 3) {
            logToTerminal("[ERROR] Usage: modify <id> <coordinates...> [glyph]", "error");
            return;
        }

        const targetId = parseInt(tokens[1]);
        const objIndex = objectDatabase.findIndex(o => o.id === targetId && o.active);

        if (objIndex === -1) {
            logToTerminal(`[ERROR] Active Object ID ${targetId} not found in database.`, "error");
            return;
        }

        const obj = objectDatabase[objIndex];

        if (obj.type === 'line' || obj.type === 'rect') {
            if (tokens.length < 6) {
                logToTerminal(`[ERROR] Modify parameters for ${obj.type.toUpperCase()} require: <x1> <y1> <x2> <y2> [glyph]`, "error");
                return;
            }
            const x1 = parseInt(tokens[2]);
            const y1 = parseInt(tokens[3]);
            const x2 = parseInt(tokens[4]);
            const y2 = parseInt(tokens[5]);
            const glyph = tokens[6] ? tokens[6].charAt(0) : obj.glyph;

            if (isNaN(x1) || isNaN(y1) || isNaN(x2) || isNaN(y2)) {
                logToTerminal("[ERROR] Invalid integer coordinate parameter.", "error");
                return;
            }
            obj.x1 = x1; obj.y1 = y1; obj.x2 = x2; obj.y2 = y2; obj.glyph = glyph;
        } 
        else if (obj.type === 'circle') {
            if (tokens.length < 5) {
                logToTerminal(`[ERROR] Modify parameters for CIRCLE require: <cx> <cy> <radius> [glyph]`, "error");
                return;
            }
            const cx = parseInt(tokens[2]);
            const cy = parseInt(tokens[3]);
            const r = parseInt(tokens[4]);
            const glyph = tokens[5] ? tokens[5].charAt(0) : obj.glyph;

            if (isNaN(cx) || isNaN(cy) || isNaN(r)) {
                logToTerminal("[ERROR] Invalid integer parameters.", "error");
                return;
            }
            obj.x1 = cx; obj.y1 = cy; obj.x2 = r; obj.glyph = glyph;
        } 
        else if (obj.type === 'tri') {
            if (tokens.length < 8) {
                logToTerminal(`[ERROR] Modify parameters for TRIANGLE require: <x1> <y1> <x2> <y2> <x3> <y3> [glyph]`, "error");
                return;
            }
            const x1 = parseInt(tokens[2]);
            const y1 = parseInt(tokens[3]);
            const x2 = parseInt(tokens[4]);
            const y2 = parseInt(tokens[5]);
            const x3 = parseInt(tokens[6]);
            const y3 = parseInt(tokens[7]);
            const glyph = tokens[8] ? tokens[8].charAt(0) : obj.glyph;

            if (isNaN(x1) || isNaN(y1) || isNaN(x2) || isNaN(y2) || isNaN(x3) || isNaN(y3)) {
                logToTerminal("[ERROR] Coordinates must be valid integers.", "error");
                return;
            }
            obj.x1 = x1; obj.y1 = y1; obj.x2 = x2; obj.y2 = y2; obj.x3 = x3; obj.y3 = y3; obj.glyph = glyph;
        }

        redrawAll();
        logToTerminal(`[SUCCESS] Object ID ${targetId} successfully updated. Canvas redrawn.`, "success");
        return;
    }

    // Default error line if command name wasn't matching
    logToTerminal(`[ERROR] Command unrecognized: '${mainCommand}'. Type 'help' for support.`, "error");
}

/* ==========================================================================
   SIMULATED MACRO DRAW SCRIPTS
   ========================================================================== */

function runPreset(presetName) {
    // Stop any running macros
    stopCurrentMacro();

    const macroId = currentMacroId;
    let cmdSequence = [];

    if (presetName === 'house') {
        cmdSequence = [
            "clear",
            "add rect 22 14 58 35 #",
            "add tri 22 14 58 14 40 4 *",
            "add rect 36 24 44 35 |",
            "add line 10 35 70 35 =",
            "add circle 40 9 2 o"
        ];
    } else if (presetName === 'circles') {
        cmdSequence = [
            "clear",
            "add circle 40 20 4 @",
            "add circle 40 20 8 O",
            "add circle 40 20 12 o",
            "add circle 40 20 16 *",
            "add circle 40 20 20 ."
        ];
    } else if (presetName === 'grid') {
        cmdSequence = [
            "clear",
            "add line 0 0 79 39 +",
            "add line 0 39 79 0 +",
            "add rect 20 10 60 30 =",
            "add circle 40 20 9 @",
            "add tri 40 4 16 29 64 29 *"
        ];
    }

    executeSequence(cmdSequence, macroId);
}

function executeSequence(commands, macroId) {
    let index = 0;
    
    function next() {
        if (macroId !== currentMacroId) return;
        if (index < commands.length) {
            const currentCmd = commands[index++];
            typeCommand(currentCmd, () => {
                if (macroId !== currentMacroId) return;
                activeMacroInterval = setTimeout(next, 450); // Delay between shape commands
            }, macroId);
        }
    }
    next();
}

// Emulates keypresses character-by-character into console input before executing
function typeCommand(cmdStr, callback, macroId) {
    const inputEl = document.getElementById('terminal-cli-input');
    if (!inputEl) return;

    inputEl.value = "";
    let charIdx = 0;

    function pressKey() {
        if (macroId !== currentMacroId) return;
        if (charIdx < cmdStr.length) {
            inputEl.value += cmdStr.charAt(charIdx++);
            // Add slight randomness to typing cadence
            const delay = 25 + Math.random() * 20; 
            activeMacroInterval = setTimeout(pressKey, delay);
        } else {
            // Wait slightly after finished typing and submit command
            activeMacroInterval = setTimeout(() => {
                if (macroId !== currentMacroId) return;
                submitTerminalCommand();
                if (callback) callback();
            }, 150);
        }
    }
    pressKey();
}

/* ==========================================================================
   CONTACT FORM HANDLER (MOCK SUBMISSION)
   ========================================================================== */
function handleFormSubmit(event) {
    event.preventDefault();

    const name = document.getElementById('form-name').value;
    const email = document.getElementById('form-email').value;
    const subject = document.getElementById('form-subject').value;
    const message = document.getElementById('form-message').value;
    const submitBtn = document.querySelector('.btn-submit-form');
    const submitText = document.getElementById('btn-submit-text');
    const feedback = document.getElementById('form-feedback-message');

    // Display sending status loader
    submitBtn.style.pointerEvents = 'none';
    submitText.textContent = "Sending...";
    feedback.className = "form-feedback";
    feedback.textContent = "";

    setTimeout(() => {
        // Mock success return
        submitBtn.style.pointerEvents = 'auto';
        submitText.textContent = "Send Message";
        feedback.className = "form-feedback success";
        feedback.textContent = `Thank you, ${name}! Your demo message has been sent successfully.`;
        
        // Reset form inputs
        document.getElementById('portfolio-contact-form').reset();

        // Auto fadeout success message
        setTimeout(() => {
            feedback.className = "form-feedback";
        }, 5000);
    }, 1500);
}
