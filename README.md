# Menu Driven 2D Graphics Editor — E-Portfolio

This project is a premium, single-page e-portfolio website for **Parthiban S** (B.Tech in Artificial Intelligence & Machine Learning at Reva University). It showcases his C-based **Menu Driven 2D Graphics Editor** project.

The website features a live, fully-interactive in-browser C Console and Canvas Simulator that mimics the original CLI program's behavior.

---

## 🚀 Key Features

* **Glassmorphism Design**: Modern, responsive dark-theme design with sidebar navigation and glowing animations.
* **Interactive CLI Terminal**: Type C-style graphics commands directly in the browser (e.g., `add circle 40 20 8 @`, `clear`, `list`).
* **ASCII Graphics Canvas**: Renders drawn lines, circles, rectangles, and triangles in real-time onto a `40 x 80` character matrix.
* **Drawing Algorithms**: Ports original C drawing algorithms (**Bresenham's Line Algorithm** and **Midpoint Circle Algorithm**) to Javascript.
* **Preset Macros**: Buttons to automatically type and draw complex shapes (like a house or concentric rings) character-by-character.

---

## 📂 File Structure

* **`index.html`**: The website structure, including descriptions of the project, diagrams, code examples, and the terminal layout.
* **`style.css`**: Design stylings, glassmorphism card properties, and text matrix layout.
* **`script.js`**: Core Javascript logic containing the coordinate calculations, CLI command interpreter, pre-scripted macros, and page scrolling triggers.

---

## 💻 How to Open the Website

### Method 1: Double-Click (Simple)
Open your file explorer, navigate to the project directory, and double-click **`index.html`**. It will open instantly in your default web browser.

### Method 2: Local HTTP Server (Recommended)
To ensure all script components load securely, open a terminal in this directory and run:

```bash
python -m http.server 8000
```
Then, visit **`http://localhost:8000`** in your browser.
